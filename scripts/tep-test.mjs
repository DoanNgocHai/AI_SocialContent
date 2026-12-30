import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { parseEnv } from "node:util";

const action = process.argv[2] ?? "init";
if (
	![
		"init",
		"up",
		"test",
		"voice",
		"dynamic",
		"styles",
		"vietnamese",
		"karaoke",
		"down",
	].includes(action)
)
	throw Error(
		"init | up | test | voice | dynamic | styles | vietnamese | karaoke | down",
	);
const clean = process.argv[3] === "--clean";
if (
	process.argv.length > (clean ? 4 : 3) ||
	(clean &&
		!["init", "up", "test", "dynamic", "styles", "down"].includes(action))
)
	throw Error("Use --clean with init, up, test, dynamic, styles or down");
const project = clean ? "ns-tep-clean" : "ns-tep-test";
const ports = clean
	? {
			PG_PORT: "55437",
			REDIS_PORT: "56382",
			API_PORT: "44007",
			WEB_PORT: "33007",
		}
	: {
			PG_PORT: "55436",
			REDIS_PORT: "56381",
			API_PORT: "44006",
			WEB_PORT: "33006",
		};
const dir = clean ? ".local/tep-clean" : ".local/tep-test",
	file = dir + "/.env";
mkdirSync(dir, { recursive: true });
const config = {
	POSTGRES_DB: "ns_video_test",
	POSTGRES_USER: "tep_test",
	...ports,
	APP_BASE_URL: "http://127.0.0.1:" + ports.WEB_PORT,
	API_BASE_URL: "http://127.0.0.1:" + ports.API_PORT,
	REDIS_URL: "redis://127.0.0.1:" + ports.REDIS_PORT,
	EXTERNAL_MODE: "simulation",
	AI_COST_POLICY: "FREE_ONLY",
	PUBLISH_LIVE_ENABLED: "false",
};
const secret = () => randomBytes(32).toString("hex");
const db = (password) =>
	"postgresql://tep_test:" +
	password +
	"@127.0.0.1:" +
	ports.PG_PORT +
	"/ns_video_test";
const password = secret();
const fresh = {
	...config,
	POSTGRES_PASSWORD: password,
	SESSION_SECRET: secret(),
	DATABASE_URL: db(password),
};
try {
	writeFileSync(
		file,
		Object.entries(fresh)
			.map(([k, v]) => k + "=" + v)
			.join("\n") + "\n",
		{ flag: "wx", mode: 0o600 },
	);
} catch (e) {
	if (e.code !== "EEXIST") throw e;
}
const values = parseEnv(readFileSync(file, "utf8"));
if (
	Object.keys(values).some((k) => !Object.hasOwn(fresh, k)) ||
	Object.entries(config).some(([k, v]) => values[k] !== v) ||
	![values.POSTGRES_PASSWORD, values.SESSION_SECRET].every((v) =>
		/^[a-f0-9]{64}$/.test(v),
	) ||
	values.DATABASE_URL !== db(values.POSTGRES_PASSWORD)
)
	throw Error("Unexpected Tép test environment");
// Keep personal .env, OAuth, Compose overrides and service endpoints out.
const env = { ...values };
for (const [key, value] of Object.entries(process.env))
	if (
		/^(path|pathext|systemroot|windir|temp|tmp|userprofile|home|appdata|localappdata|programfiles(\(x86\))?|comspec)$/i.test(
			key,
		)
	)
		env[key] = value;
const run = (cmd, args) => execFileSync(cmd, args, { stdio: "inherit", env });
if (action === "up" || action === "down")
	run("docker", [
		"compose",
		"-p",
		project,
		"--env-file",
		file,
		"-f",
		"compose.yaml",
		"-f",
		"compose.tep.yaml",
		...(clean ? ["-f", "compose.tep-clean.yaml"] : []),
		action,
		...(action === "up" ? ["--build", "--wait"] : []),
	]);
if (action === "styles")
	for (const flag of ["--studio-v3", "--knowledge"])
		run(process.execPath, ["tests/integration/ai-browser.mjs", flag]);
if (action === "test")
	for (const args of [
		["--tep", "--studio-layout"],
		["--tep-mixed"],
		["--tep-flow"],
		["--curious"],
	])
		run(process.execPath, [
			"tests/integration/ai-browser.mjs",
			"--flow-cli",
			...args,
		]);
if (action === "karaoke") {
	for (const name of [
		"config.json",
		"tokenizer.json",
		"vocabulary.txt",
		"model.bin",
	]) {
		if (!statSync(".local/models/whisper-small/" + name).isFile())
			throw Error("Missing Whisper file " + name);
	}
	run("docker", [
		"compose",
		"-p",
		project,
		"--env-file",
		file,
		"-f",
		"compose.yaml",
		"-f",
		"compose.tep.yaml",
		"-f",
		"compose.tep-karaoke.yaml",
		"up",
		"--no-deps",
		"--no-build",
		"--wait",
		"worker",
	]);
}
if (["dynamic", "vietnamese", "karaoke"].includes(action))
	run(process.execPath, [
		"tests/integration/ai-browser.mjs",
		"--flow-cli",
		"--tep",
		"--tep-dynamic",
		...(action !== "dynamic" ? ["--tep-vietnamese"] : []),
		...(action === "karaoke" ? ["--tep-karaoke"] : []),
		"--studio-layout",
	]);
if (action === "voice")
	run(process.execPath, [
		"tests/integration/ai-browser.mjs",
		"--flow-cli",
		"--tep",
		"--tep-voice",
	]);
console.log("Tép", action, "OK", config.APP_BASE_URL);
