import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
const secret = () => randomBytes(32).toString("hex");
const password = secret();
const values = {
	POSTGRES_PASSWORD: password,
	SESSION_SECRET: secret(),
	ENCRYPTION_KEY: secret(),
	PG_PORT: 55438,
	REDIS_PORT: 56388,
	API_PORT: 44008,
	WEB_PORT: 33008,
	API_BASE_URL: "http://localhost:44008",
	APP_BASE_URL: "http://localhost:33008",
	DATABASE_URL: `postgresql://nextsocial:${password}@127.0.0.1:55438/nextsocial`,
	REDIS_URL: "redis://127.0.0.1:56388",
};
const template = readFileSync(".env.example", "utf8");
writeFileSync(
	".env",
	template.replace(/^(\w+)=.*$/gm, (line, key) =>
		Object.hasOwn(values, key) ? `${key}=${values[key]}` : line,
	),
	{ flag: "wx", mode: 0o600 },
);
