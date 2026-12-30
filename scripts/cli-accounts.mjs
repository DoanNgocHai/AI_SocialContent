import { execFile, spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createServer as createLocal, get as getLocal } from "node:http";
import { createServer, get } from "node:https";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";
import { editorialQuotaMessages } from "@ns/contracts";
import { codexReport, localEnv, quotaIssue } from "./editorial-host.mjs";
import { agy, claudePath, codex } from "./studio-cli.mjs";

const origin = "https://localhost:44409";
const options = { env: localEnv(), cwd: tmpdir(), windowsHide: true };
const tools = [
	{ id: "codex", name: "OpenAI · Codex", bin: codex, args: ["login"] },
	{ id: "agy", name: "Google · Antigravity", bin: agy, args: ["login"] },
	{
		id: "claude",
		name: "Claude Code",
		bin: claudePath,
		args: ["auth", "login", "--claudeai"],
	},
];
function query(bin, args) {
	return new Promise((resolve) =>
		execFile(
			bin,
			args,
			{ ...options, timeout: 20000, maxBuffer: 262144 },
			(err, out, stderr) => {
				let data;
				try {
					data = JSON.parse(out);
				} catch {}
				resolve({
					data,
					email: data?.email ?? (out + stderr).match(/[\w.+-]+@[\w.-]+/)?.[0],
					ok: !err,
					loggedOut: /not logged in|not signed in/i.test(out + stderr),
				});
			},
		),
	);
}
export function limits(id, data) {
	const windows = [];
	function add(label, n, time) {
		if (Number.isFinite(n) && n >= 0 && n <= 100)
			windows.push({
				label,
				left: Math.round(n * 100) / 100,
				reset: Number.isFinite(time) && time > 0 ? time : null,
			});
	}
	if (id === "codex") {
		for (const bucket of [data?.primary, data?.secondary]) {
			if (!Number.isFinite(bucket?.usedPercent)) continue;
			const mins = bucket.windowDurationMins;
			add(
				mins === 10080
					? "Tuần"
					: mins % 60 === 0
						? mins / 60 + " giờ"
						: mins + " phút",
				100 - bucket.usedPercent,
				bucket.resetsAt * 1000,
			);
		}
	}
	if (id === "agy" && data?.status === "SUCCESS") {
		for (const group of data.command?.data?.groups ?? [])
			for (const b of group.buckets ?? []) {
				if (b.id === "gemini-weekly" && Number.isFinite(b.remaining_fraction))
					add("Tuần", b.remaining_fraction * 100, Date.parse(b.reset_time));
			}
	}
	return windows;
}
async function inspect({ id, name, bin }) {
	const available = !!bin && existsSync(bin);
	const row = {
		id,
		name,
		available,
		limits: [],
		note: "",
		status: available ? "Chưa xác định" : "Chưa cài đặt",
	};
	if (!available) return row;
	try {
		const auth = await query(
			bin,
			id === "agy"
				? ["login", "--status"]
				: id === "codex"
					? ["login", "status"]
					: ["auth", "status"],
		);
		const signed =
			id === "claude"
				? auth.data?.loggedIn
				: auth.ok
					? true
					: auth.loggedOut
						? false
						: undefined;
		if (signed === false) row.status = "Chưa đăng nhập";
		if (!signed) return row;
		row.status = "Đã đăng nhập";
		function identify(email) {
			if (typeof email === "string" && /^[\w.+-]+@[\w.-]+$/.test(email))
				row.status +=
					" · " + email[0] + "***" + email.slice(email.indexOf("@"));
		}
		if (id !== "codex") identify(auth.email);
		if (id === "claude") {
			row.note = "Dùng /usage trong Claude Code để xem hạn mức.";
			return row;
		}
		const data =
			id === "codex"
				? await codexReport(options, identify)
				: (await query(bin, ["usage", "--json"])).data;
		if (id === "codex" && /^[a-z]{2,16}$/i.test(data?.planType ?? ""))
			row.status += " · " + data.planType;
		row.limits = limits(id, data);
		const issue = quotaIssue(id, data);
		if (issue) row.note = editorialQuotaMessages[issue];
	} catch {
		row.note = "Không đọc được trạng thái CLI.";
	}
	return row;
}
export const snapshot = async () => ({
	rows: await Promise.all(tools.map(inspect)),
	time: Date.now(),
});

function owner(workspace, cookie, ca, local = false) {
	const session = cookie?.match(
		/(?:^|;\s*)(nextsocial_session=[a-f0-9]{64})(?:;|$)/,
	)?.[1];
	if (!session) return false;
	return new Promise((resolve) => {
		const req = (local ? getLocal : get)(
			(local ? "http://127.0.0.1:44006" : origin) +
				"/api/v1/workspaces/" +
				workspace,
			{ ca, headers: { Cookie: session }, timeout: 5000 },
			(res) => {
				let body = "";
				res.on("data", (chunk) => (body += chunk));
				res.on("error", () => resolve(false));
				res.on("end", () => {
					try {
						const w = JSON.parse(body);
						resolve(
							res.statusCode === 200 &&
								w.id === workspace &&
								w.role === "OWNER",
						);
					} catch {
						resolve(false);
					}
				});
			},
		);
		req.on("timeout", () => req.destroy());
		req.on("error", () => resolve(false));
	});
}
let active;
async function login(tool) {
	if (active) return 409;
	const proc = spawn(tool.bin, tool.args, { ...options, stdio: "ignore" });
	active = proc;
	const clear = () => {
		if (active === proc) active = undefined;
	};
	const timer = setTimeout(() => {
		if (active === proc) proc.kill();
	}, 300000);
	proc.on("close", () => {
		clearTimeout(timer);
		clear();
	});
	return new Promise((resolve) => {
		proc.once("spawn", () => setTimeout(() => resolve(202), 1200));
		proc.once("exit", (code) => resolve(code === 0 ? 202 : 503));
		proc.once("error", () => {
			clear();
			resolve(503);
		});
	});
}
export async function dispatch(body, start = login) {
	if (!body || typeof body !== "object" || Array.isArray(body)) return [400];
	if (!Object.keys(body).length) return [200, await snapshot()];
	const tool = tools.find((t) => t.id === body.login);
	if (Object.keys(body).length !== 1 || !tool?.bin || !existsSync(tool.bin))
		return [400];
	return [await start(tool)];
}
export function serve(
	workspace,
	tls,
	authorize = owner,
	action = dispatch,
	local = false,
) {
	if (!/^[a-zA-Z0-9_-]{3,100}$/.test(workspace)) throw Error("workspace");
	const allowedOrigin = local ? "http://127.0.0.1:33006" : origin;
	const listener = async (req, res) => {
		const h = req.headers;
		const reply = (status, data = {}) => {
			res.writeHead(status, {
				"Content-Type": "application/json",
				"Cache-Control": "no-store",
				"Access-Control-Allow-Origin": allowedOrigin,
				"Access-Control-Allow-Credentials": "true",
				"Access-Control-Allow-Headers": "content-type,x-nextsocial",
				"Access-Control-Allow-Methods": "POST,OPTIONS",
			});
			res.end(JSON.stringify(data));
		};
		if (
			h.origin !== allowedOrigin ||
			h.host !== (local ? "127.0.0.1:44412" : "localhost:44411") ||
			req.url !== "/api/v1/cli/" + workspace
		)
			return reply(403);
		if (req.method === "OPTIONS") return reply(204);
		if (
			req.method !== "POST" ||
			h["x-nextsocial"] !== "1" ||
			h["content-type"] !== "application/json" ||
			!(Number(h["content-length"]) <= 128)
		)
			return reply(403);
		try {
			if (!h.cookie?.match(/(?:^|;\s*)nextsocial_session=[a-f0-9]{64}(?:;|$)/))
				return reply(401);
			if (!(await authorize(workspace, h.cookie, tls?.cert, local)))
				return reply(403);
			let body = "";
			for await (const chunk of req) body += chunk;
			const [status, data] = await action(JSON.parse(body));
			reply(status, data);
		} catch {
			reply(400);
		}
	};
	return local ? createLocal(listener) : createServer(tls, listener);
}
if (
	process.argv[1] &&
	import.meta.url === pathToFileURL(process.argv[1]).href
) {
	if (process.argv[3] === "--tep") {
		serve(process.argv[2], null, owner, dispatch, true).listen(
			44412,
			"127.0.0.1",
		);
	} else {
		const cert = readFileSync(".local/https/localhost.crt");
		serve(process.argv[2], {
			cert,
			key: readFileSync(".local/https/localhost.key"),
		}).listen(44411, "127.0.0.1");
	}
}
