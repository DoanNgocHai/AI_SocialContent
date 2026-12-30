import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { setTimeout as delay } from "node:timers/promises";
import { pathToFileURL } from "node:url";
import { editorialHostKey } from "@ns/contracts";
import { database } from "@ns/database";
import Redis from "ioredis";
import { tick } from "./editorial-worker.mjs";
import {
	agy,
	codex,
	nativeTransport,
	parseReply,
	pipeProcess,
} from "./studio-cli.mjs";

export function localEnv() {
	return Object.fromEntries(
		Object.entries(process.env).filter(([k]) =>
			/^(SystemRoot|WINDIR|TMP|TEMP|PATH|USERPROFILE|APPDATA|LOCALAPPDATA|HOMEDRIVE|HOMEPATH|PATHEXT|COMSPEC|USERNAME|PROGRAMFILES|PROGRAMDATA)$/i.test(
				k,
			),
		),
	);
}
export function quotaIssue(provider, report) {
	if (provider === "agy") {
		const pool = report?.command?.data?.groups
			?.flatMap((g) => g.buckets)
			.find((b) => b?.id === "gemini-weekly");
		const n = pool?.remaining_fraction;
		if (report?.status !== "SUCCESS" || !Number.isFinite(n) || n < 0 || n > 1)
			return "AGY_CHECK";
		return n < 0.1 ? "AGY_WEEK" : null;
	}
	if (provider !== "codex" || !report?.planType) return "CODEX_CHECK";
	if (!["free", "plus", "pro", "team"].includes(report.planType))
		return "CODEX_PLAN";
	if (report.credits?.hasCredits !== false) return "CODEX_CREDITS";
	for (const b of [report.primary, report.secondary]) {
		const n = b?.usedPercent;
		if (!Number.isFinite(n) || n < 0 || n > 100) return "CODEX_CHECK";
		if (n >= 95)
			return b.windowDurationMins === 10080
				? "CODEX_WEEK"
				: b.windowDurationMins === 300
					? "CODEX_SHORT"
					: "CODEX_CHECK";
	}
	return null;
}
export function hasRoom(provider, report) {
	return quotaIssue(provider, report) === null;
}
export function codexReport(opts, onAccount) {
	return new Promise((resolve) => {
		const child = spawn(
			codex,
			["app-server", "--forced-login-method", "chatgpt"],
			{ ...opts, windowsHide: true, stdio: ["pipe", "pipe", "ignore"] },
		);
		function end(value = false) {
			clearTimeout(timer);
			child.kill();
			resolve(value);
		}
		const timer = setTimeout(() => end(), 15000);
		const send = (id, method, params = {}) =>
			child.stdin.write(`${JSON.stringify({ id, method, params })}\n`);
		child.on("error", () => end());
		child.on("close", () => end());
		child.stdin.on("error", () => end());
		createInterface({ input: child.stdout }).on("line", (line) => {
			try {
				const reply = JSON.parse(line);
				if (reply.id === 1) {
					if (onAccount) send(3, "account/read", { refreshToken: false });
					else send(2, "account/rateLimits/read");
				}
				if (reply.id === 3 && onAccount) {
					onAccount(reply.result?.account?.email);
					send(2, "account/rateLimits/read");
				}
				if (reply.id === 2) end(reply.result?.rateLimits);
			} catch {
				end();
			}
		});
		send(1, "initialize", {
			clientInfo: { name: "nextsocial", version: "1.0" },
		});
	});
}
export function localTools() {
	const env = localEnv();
	const cwd = mkdtempSync(join(tmpdir(), "ns-editor-"));
	async function quota(provider) {
		const opts = { env, cwd, timeout: 10000 };
		if (provider !== "agy") {
			if (!codex) return "CODEX_CHECK";
			try {
				const status = await pipeProcess(
					[codex, "app-server", "--help"],
					"",
					opts,
				);
				if (!status.includes("--forced-login-method")) return "CODEX_CHECK";
				const issue = quotaIssue("codex", await codexReport({ env, cwd }));
				if (issue === "CODEX_CHECK") {
					try {
						await pipeProcess([codex, "login", "status"], "", opts);
					} catch {
						return "CODEX_LOGIN";
					}
				}
				if (issue) return issue;
			} catch {
				return "CODEX_CHECK";
			}
		}
		if (provider !== "codex") {
			if (!agy) return "AGY_CHECK";
			try {
				const reply = await pipeProcess([agy, "usage", "--json"], "", {
					...opts,
					timeout: 20000,
				});
				return quotaIssue("agy", JSON.parse(reply)) ?? true;
			} catch {
				try {
					await pipeProcess([agy, "login", "--status"], "", opts);
				} catch {
					return "AGY_LOGIN";
				}
				return "AGY_CHECK";
			}
		}
		return true;
	}
	const transport = nativeTransport(async () => ({
		cwd: mkdtempSync(join(tmpdir(), "ns-run-")),
		env,
		maxCharge: 0,
		isolated: true,
	}));
	return {
		quota,
		async ask(provider, prompt) {
			if (!["codex", "agy"].includes(provider)) throw Error("Unavailable");
			const raw = await transport({ provider, input: JSON.stringify(prompt) });
			return parseReply(provider, raw);
		},
	};
}
async function main() {
	if (!agy || !codex) throw Error("Thiếu CLI.");
	const workspaceId = process.argv[2];
	if (!/^[a-zA-Z0-9_-]{3,100}$/.test(workspaceId ?? ""))
		throw Error("Cần mã workspace.");
	const {
		POSTGRES_DB,
		POSTGRES_USER,
		POSTGRES_PASSWORD,
		PG_PORT,
		REDIS_PORT,
		SESSION_SECRET: secret,
	} = process.env;
	if (
		!secret ||
		secret.length < 32 ||
		!POSTGRES_PASSWORD ||
		!Number(PG_PORT) ||
		!Number(REDIS_PORT)
	)
		throw Error("Thiếu cấu hình local.");
	process.env.DATABASE_URL =
		"postgresql://" +
		encodeURIComponent(POSTGRES_USER || "nextsocial") +
		":" +
		encodeURIComponent(POSTGRES_PASSWORD) +
		"@127.0.0.1:" +
		Number(PG_PORT) +
		"/" +
		encodeURIComponent(POSTGRES_DB || "nextsocial");
	const redisUrl = `redis://127.0.0.1:${Number(REDIS_PORT)}`;
	process.env.REDIS_URL = redisUrl;
	const db = database();
	const redis = new Redis(redisUrl, { maxRetriesPerRequest: 1 });
	const tools = localTools();
	const key = editorialHostKey(workspaceId);
	const heartbeat = () => redis.set(key, "1", "EX", 35);
	try {
		if (
			!(await db.workspace.findUnique({
				where: { id: workspaceId },
				select: { id: true },
			}))
		)
			throw Error("Workspace không tồn tại.");
		await heartbeat();
		const timer = setInterval(() => heartbeat().catch(() => {}), 10000);
		console.log("Studio · Codex + Antigravity · chỉ Owner. Ctrl+C để dừng.");
		try {
			for (;;) {
				if (!(await tick({ workspaceId, redis, db, secret, ...tools })))
					await delay(1800);
			}
		} finally {
			clearInterval(timer);
		}
	} finally {
		redis.disconnect();
		await db.$disconnect();
	}
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
	main().catch(() => {
		console.error(
			"Không chạy được host. Kiểm tra mã workspace, .env và dịch vụ local.",
		);
		process.exitCode = 1;
	});
