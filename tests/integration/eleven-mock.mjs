import { execFileSync } from "node:child_process";
// Loaded only in the isolated API container, never in the local application.
if (new URL(process.env.DATABASE_URL).pathname !== "/ns_video_test")
	throw Error("test DB required");
const original = globalThis.fetch;
globalThis.fetch = async (input, opts) => {
	if (new URL(input).hostname.endsWith("vieneu.io")) {
		const route = new URL(input).pathname;
		if (["/api/v1/balance", "/api/v1/audio/speech"].includes(route)) {
			if (
				opts.headers.Authorization !== "Bearer vn_mock_valid_123456789" ||
				opts.redirect !== "error"
			)
				return new Response(null, { status: 401 });
			if (route.endsWith("/balance")) return Response.json({ remaining: 1234 });
			const body = JSON.parse(opts.body);
			if (
				body.model !== "vieneu-v4" ||
				body.voice !== "ban-mai" ||
				body.response_format !== "wav"
			)
				throw Error("Unexpected account voice");
			return sound("wav", 2.5);
		}
		assertFree(opts);
		const url = new URL(input);
		if (
			url.pathname === "/api/v1/voices" &&
			url.searchParams.get("engine") === "v4"
		) {
			return Response.json({
				voices: [
					"lan-bac",
					"nam-trung",
					"ban-mai",
					"bad-file",
					"quota",
					"bad-link",
				].map((id, i) => ({
					id,
					name: ["Lan Bắc", "Nam Trung", "Ban Mai"][i] ?? id,
					engine: "v4",
					kind: "catalog",
					gender: i === 1 ? "male" : "female",
					region: ["north", "central", "south"][i] ?? null,
					description: i === 2 ? "Kể chuyện" : "Tin tức",
				})),
			});
		}
		if (url.pathname === "/giong-doc/bad-link")
			return new Response(
				'<audio src="https://example.org/api/tts/voices/abcdef123456abcdef123456/sample">',
			);
		if (url.pathname === "/giong-doc/ban-mai")
			return new Response(
				'<audio controls src="/api/tts/voices/abcdef123456abcdef123456/sample?v=11">',
			);
		if (url.pathname === "/api/tts/voices/abcdef123456abcdef123456/sample")
			return sound("mp3");
		if (url.pathname === "/api/v1/free")
			return Response.json({
				available: true,
				sign_in_required: false,
				remaining: { characters: 1000, requests: 3 },
				limits: { characters_per_request: 1000 },
			});
		if (url.pathname === "/api/v1/free/audio/speech") {
			const body = JSON.parse(opts.body);
			if (body.response_format !== "wav" || !body.input)
				throw Error("wrong free body");
			if (body.voice === "quota") return new Response(null, { status: 429 });
			if (body.voice === "bad-file")
				return new Response("bad", {
					headers: { "content-type": "audio/wav" },
				});
			if (body.voice === "ban-mai") return sound("wav");
		}
		throw Error("Unexpected VieNeu route");
	}
	if (!String(input).startsWith("https://api.elevenlabs.io/"))
		return original(input, opts);
	const key = opts.headers["xi-api-key"];
	if (!key?.startsWith("test-eleven-key-"))
		return new Response(null, { status: 401 });
	const path = new URL(input).pathname;
	if (path === "/v1/user/subscription")
		return Response.json({
			tier: key.endsWith("paid") ? "starter" : "free",
			max_credit_limit_extension: key.endsWith("unknown") ? undefined : 0,
			can_extend_character_limit: false,
			character_limit: 10000,
			character_count: key.endsWith("quota") ? 10000 : 10,
		});
	if (path === "/v2/voices")
		return Response.json({
			voices: [
				{ voice_id: "premium", name: "Paid", category: "professional" },
				{ voice_id: "one", name: "An", category: "premade" },
				{ voice_id: "two", name: "Lan" },
			],
		});
	if (
		!path.startsWith("/v1/text-to-speech/") ||
		new URL(input).searchParams.get("output_format") !== "pcm_16000"
	)
		return new Response(null, { status: 400 });
	if (path.endsWith("/premium")) return new Response(null, { status: 402 });
	const body = JSON.parse(opts.body);
	if (!body.text || body.language_code !== "vi") throw Error("bad input");
	await new Promise((done) => setTimeout(done, 2000));
	if (key.endsWith("bad")) return Response.json({ invalid: true });
	if (
		key.endsWith("valid") &&
		(body.model_id !== "eleven_v3" ||
			!path.endsWith(
				["Một buổi sáng.", "Nắng nhẹ."].includes(body.text) ? "/one" : "/two",
			))
	)
		return new Response(null, { status: 400 });
	return new Response(new Uint8Array(64000), {
		headers: { "Content-Type": "audio/pcm" },
	});
};

function assertFree(opts) {
	if (
		opts.headers?.authorization ||
		opts.headers?.Authorization ||
		opts.headers?.["xi-api-key"] ||
		opts.redirect !== "error"
	)
		throw Error("Unexpected credential or redirect");
}
function sound(format, duration = 1.5) {
	const bytes = execFileSync("ffmpeg", [
		"-loglevel",
		"error",
		"-f",
		"lavfi",
		"-i",
		`sine=frequency=400:duration=${duration}:sample_rate=24000`,
		"-f",
		format,
		"pipe:1",
	]);
	if (format === "wav") {
		// Finalize the streamed FFmpeg header as a complete RIFF file.
		const start = bytes.indexOf("data");
		if (start < 36 || bytes.readUInt32LE(start + 4) !== 0xffffffff)
			throw Error("unexpected streamed WAV");
		bytes.writeUInt32LE(bytes.length - 8, 4);
		bytes.writeUInt32LE(bytes.length - start - 8, start + 4);
	}
	return new Response(bytes, {
		headers: { "content-type": format === "mp3" ? "audio/mpeg" : "audio/wav" },
	});
}
