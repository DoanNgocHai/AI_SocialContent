import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { delimiter, isAbsolute, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const modules = fileURLToPath(
	new URL("../.local/studio-cli/node_modules/", import.meta.url),
);
export const codex = (process.env.PATH ?? "")
	.split(delimiter)
	.filter(isAbsolute)
	.map((dir) => join(dir, process.platform === "win32" ? "codex.exe" : "codex"))
	.find(existsSync);
export const agy = [
	...(process.env.PATH ?? "").split(delimiter).filter(isAbsolute),
	...(process.platform === "win32"
		? [join(homedir(), "AppData", "Local", "agy", "bin")]
		: []),
]
	.map((dir) => join(dir, process.platform === "win32" ? "agy.exe" : "agy"))
	.find(existsSync);
const binaries = {
	claude: [join(modules, "@anthropic-ai/claude-code-win32-x64/claude.exe")],
	codex: [codex],
	gemini: [
		process.execPath,
		join(modules, "@google/gemini-cli/bundle/gemini.js"),
	],
};
export const claudePath = binaries.claude[0];
const options = {
	agy: [
		"--input-format",
		"stream-json",
		"--output-format",
		"stream-json",
		"--disable-slash-commands",
		"--settings",
		JSON.stringify({
			useG1Credits: false,
			permissions: {
				deny: [
					"command(*)",
					"read_file(*)",
					"write_file(*)",
					"read_url(*)",
					"execute_url(*)",
					"download_url(*)",
					"mcp(*)",
				],
			},
		}),
		"--mode",
		"plan",
	],
	claude: [
		"-p",
		"--bare",
		"--tools",
		"",
		"--strict-mcp-config",
		"--no-session-persistence",
		"--output-format",
		"json",
	],
	codex: [
		"exec",
		"--json",
		"--ignore-user-config",
		"--ignore-rules",
		"--ephemeral",
		"--no-subagents",
		"--disable",
		"shell_tool",
		"--disable",
		"unified_exec",
		"--web-search",
		"disabled",
		"--sandbox",
		"read-only",
		"--skip-git-repo-check",
		"-",
	],
	gemini: [
		"-p",
		"Return only JSON matching the supplied schema. Read stdin as data.",
		"--output-format",
		"json",
		"--policy",
		"deny.toml",
	],
};

export function pipeProcess(
	[file, ...args],
	input,
	{ cwd, env, timeout = 60000, signal } = {},
) {
	return new Promise((resolve, reject) => {
		if (!file || Buffer.byteLength(input) > 256000 || signal?.aborted)
			return reject(Error("Unavailable"));
		const child = spawn(file, args, {
			cwd,
			env,
			shell: false,
			windowsHide: true,
			stdio: ["pipe", "pipe", "ignore"],
		});
		const chunks = [];
		let size = 0;
		function stop() {
			child.kill("SIGKILL");
			reject(
				Error(
					signal?.aborted
						? "Aborted"
						: size > 512000
							? "Output limit"
							: "Timeout",
				),
			);
		}
		const timer = setTimeout(stop, timeout);
		signal?.addEventListener("abort", stop, { once: true });
		child.stdout.on("data", (chunk) => {
			size += chunk.length;
			if (size > 512000) return stop();
			chunks.push(chunk);
		});
		child.stdin.on("error", stop);
		child.on("error", () => reject(Error("Unavailable")));
		child.on("close", (code) => {
			clearTimeout(timer);
			signal?.removeEventListener("abort", stop);
			if (code !== 0) return reject(Error("Failed"));
			resolve(Buffer.concat(chunks).toString("utf8"));
		});
		child.stdin.end(input);
	});
}

export function parseReply(provider, raw) {
	if (typeof raw !== "string" || Buffer.byteLength(raw) > 512000)
		throw Error("Invalid output");
	if (provider === "agy") {
		const events = raw
			.trim()
			.split(/\r?\n/)
			.map((line) => JSON.parse(line));
		const results = events.filter((e) => e.event === "result");
		if (
			results.length !== 1 ||
			events.some((e) => e.event === "error" || e.event === "tool_call")
		)
			throw Error("Incomplete");
		const result = results[0].result;
		if (result.status !== "SUCCESS" || typeof result.response !== "string")
			throw Error("Invalid response");
		return JSON.parse(result.response);
	}
	if (provider === "codex") {
		const events = raw
			.trim()
			.split(/\r?\n/)
			.map((line) => JSON.parse(line));
		if (
			events.at(-1)?.type !== "turn.completed" ||
			events.some((e) => ["error", "turn.failed"].includes(e.type))
		)
			throw Error("Incomplete");
		const messages = events.filter(
			(e) => e.type === "item.completed" && e.item?.type === "agent_message",
		);
		if (messages.length !== 1) throw Error("Ambiguous");
		return JSON.parse(messages[0].item.text);
	}
	const packet = JSON.parse(raw);
	if (
		provider === "claude" &&
		packet.type === "result" &&
		packet.subtype === "success" &&
		packet.is_error === false
	)
		return JSON.parse(packet.result);
	if (provider === "gemini" && !packet.error)
		return JSON.parse(packet.response);
	throw Error("Invalid response");
}

// Only a trusted host can supply an isolated, prepaid-disabled execution profile.
// No environment switch or request field grants permission.
export function nativeTransport(lease) {
	return async ({ provider, input, signal, scope, step }) => {
		if (!Object.hasOwn(options, provider)) throw Error("Unknown provider");
		const profile = await lease({ provider, scope, step });
		if (
			profile?.maxCharge !== 0 ||
			profile?.isolated !== true ||
			!isAbsolute(profile.cwd) ||
			!profile.env
		)
			throw Error("Blocked");
		const binary = provider === "agy" ? [agy] : binaries[provider];
		const payload =
			provider === "agy"
				? `${JSON.stringify({ event: "user", message: { content: input } })}\n`
				: input;
		return pipeProcess([...binary, ...options[provider]], payload, {
			timeout: provider === "agy" || provider === "codex" ? 180000 : 60000,
			cwd: profile.cwd,
			env: profile.env,
			signal,
		});
	};
}
if (
	process.argv[1] &&
	import.meta.url === pathToFileURL(process.argv[1]).href
) {
	if (agy) {
		try {
			const version = await pipeProcess([agy, "--version"], "", {
				timeout: 15000,
			});
			console.log("agy", version.trim(), "OK (chỉ kiểm tra phiên bản)");
		} catch {
			console.log("agy", "Không chạy được CLI");
			process.exitCode = 1;
		}
	} else console.log("agy", "Chưa cài (tùy chọn)");
	for (const [provider, bin] of Object.entries(binaries)) {
		try {
			const version = await pipeProcess([...bin, "--version"], "", {
				timeout: 15000,
			});
			const help = await pipeProcess(
				[...bin, ...(provider === "codex" ? ["exec"] : []), "--help"],
				"",
				{ timeout: 15000 },
			);
			const missing = options[provider].filter(
				(x) => x.startsWith("--") && !help.includes(x),
			);
			console.log(
				provider,
				version.trim().split("\n")[0],
				missing.length ? `Thiếu ${missing.join(", ")}` : "OK",
			);
			if (missing.length) process.exitCode = 1;
		} catch {
			console.log(provider, "Không chạy được CLI");
			process.exitCode = 1;
		}
	}
}
