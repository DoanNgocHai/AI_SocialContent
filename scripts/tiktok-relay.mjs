import { createServer } from "node:http";
import { pathToFileURL } from "node:url";

const path = "/api/v1/integrations/tiktok/callback";
export function relay() {
	return createServer((req, res) => {
		res.setHeader("Cache-Control", "no-store");
		res.setHeader("Referrer-Policy", "no-referrer");
		res.setHeader(
			"Content-Security-Policy",
			"default-src 'none'; frame-ancestors 'none'",
		);
		const [route, ...query] = req.url.split("?");
		if (req.method !== "GET" || route !== path) return res.writeHead(404).end();
		const input = new URLSearchParams(query.join("?"));
		const state = input.get("state");
		const code = input.get("code");
		const error = input.get("error");
		if (
			!/^[a-f0-9]{64}$/.test(state) ||
			input.getAll("state").length !== 1 ||
			input.getAll("code").length + input.getAll("error").length !== 1 ||
			(!code && !error) ||
			code?.length > 4096
		)
			return res.writeHead(400).end();
		const target = new URL(path, "https://localhost:44409");
		target.searchParams.set("state", state);
		if (code) target.searchParams.set("code", code);
		else
			target.searchParams.set(
				"error",
				error === "access_denied" ? "access_denied" : "failed",
			);
		res.writeHead(303, { Location: target.href }).end();
	});
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
	relay().listen(8789, "127.0.0.1");
