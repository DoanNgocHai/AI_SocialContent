import { execFile } from "node:child_process";
import {
	ForbiddenException,
	HttpException,
	ServiceUnavailableException,
	UnprocessableEntityException,
} from "@nestjs/common";
import { BoardVoice, VieNeuCatalog, VieNeuVoice } from "@ns/contracts";

// Credentials can only reach the two authenticated paths. Never follow a redirect.
async function call(
	path:
		| "/voices?engine=v4"
		| "/free"
		| "/free/audio/speech"
		| "/balance"
		| "/audio/speech"
		| { publicPath: string },
	body?: object,
	key?: string,
) {
	try {
		if ((path === "/balance" || path === "/audio/speech") !== !!key)
			throw new ForbiddenException();
		const url =
			typeof path === "string"
				? "https://api.vieneu.io/api/v1" + path
				: "https://www.vieneu.io" + path.publicPath;
		const response = await fetch(url, {
			method: body ? "POST" : "GET",
			redirect: "error",
			credentials: "omit",
			signal: AbortSignal.timeout(body ? 55000 : 8000),
			headers: {
				...(body ? { "Content-Type": "application/json" } : {}),
				...(key ? { Authorization: "Bearer " + key } : {}),
			},
			body: body ? JSON.stringify(body) : undefined,
		});
		if (response.status === 429) throw new HttpException("Quota", 429);
		if (response.status === 402) throw new HttpException("VieNeu balance", 402);
		if (response.status === 403 || response.status === 401)
			throw new ForbiddenException();
		if (!response.ok || !response.body)
			throw new UnprocessableEntityException();
		const limit = body ? 24_000_000 : 1_000_000;
		const chunks: Uint8Array[] = [];
		let size = 0;
		const reader = response.body.getReader();
		for (;;) {
			const { done, value } = await reader.read();
			if (done) break;
			size += value.length;
			if (size > limit) {
				await reader.cancel();
				throw new UnprocessableEntityException();
			}
			chunks.push(value);
		}
		const bytes = Buffer.concat(chunks);
		if (
			typeof path !== "string" &&
			path.publicPath.startsWith("/api/") &&
			!response.headers.get("content-type")?.startsWith("audio/mpeg")
		)
			throw new UnprocessableEntityException();
		if (body) {
			if (
				!/^audio\/(?:x-)?(?:wav|wave)(?:;|$)|^application\/octet-stream(?:;|$)/i.test(
					response.headers.get("content-type") ?? "",
				) ||
				bytes.toString("ascii", 0, 4) !== "RIFF" ||
				bytes.toString("ascii", 8, 12) !== "WAVE"
			)
				throw new UnprocessableEntityException();
		}
		return bytes;
	} catch (e) {
		if (e instanceof HttpException) throw e;
		throw new ServiceUnavailableException();
	}
}
async function metadata(path: "/voices?engine=v4" | "/free") {
	const bytes = await call(path);
	try {
		return JSON.parse(bytes.toString("utf8"));
	} catch {
		throw new UnprocessableEntityException();
	}
}
let cache: { until: number; voices: VieNeuVoice[] } | undefined;
export async function vieNeuCatalog() {
	if (cache && cache.until > Date.now()) return { voices: cache.voices };
	const data = await metadata("/voices?engine=v4");
	if (!Array.isArray(data?.voices)) throw new UnprocessableEntityException();
	const byId = new Map<string, VieNeuVoice>();
	for (const v of data.voices) {
		if (v?.engine !== "v4" || v.kind !== "catalog") continue;
		const row = VieNeuVoice.safeParse({
			id: v.id,
			name: v.name,
			description: v.description ?? "",
			region: v.region ?? null,
			gender: v.gender ?? null,
		});
		if (row.success) byId.set(row.data.id, row.data);
	}
	const parsed = VieNeuCatalog.safeParse({
		voices: [...byId.values()].sort((a, b) =>
			a.name.localeCompare(b.name, "vi"),
		),
	});
	if (!parsed.success) throw new UnprocessableEntityException();
	cache = { until: Date.now() + 900000, voices: parsed.data.voices };
	return parsed.data;
}
export async function vieNeuVoice(id: string) {
	const match = (await vieNeuCatalog()).voices.find((v) => v.id === id);
	if (!match) throw new UnprocessableEntityException();
	return match;
}
async function pcm(input: Buffer, format: "mp3" | "wav" = "wav") {
	return new Promise<Buffer>((resolve, reject) => {
		const child = execFile(
			"ffmpeg",
			[
				"-nostdin",
				"-v",
				"error",
				"-xerror",
				"-protocol_whitelist",
				"pipe",
				"-f",
				format,
				"-i",
				"pipe:0",
				"-map",
				"0:a:0",
				"-ac",
				"1",
				"-ar",
				"16000",
				"-f",
				"s16le",
				"pipe:1",
			],
			{
				timeout: 8000,
				windowsHide: true,
				encoding: "buffer",
				maxBuffer: 3840000,
			},
			(err, out) => {
				if (err || out.length < 16000 || out.length % 2)
					reject(new UnprocessableEntityException());
				else resolve(out);
			},
		);
		child.stdin?.on("error", () => reject(new UnprocessableEntityException()));
		child.stdin?.end(input);
	});
}
export async function vieNeuBalance(key: string): Promise<number> {
	const bytes = await call("/balance", undefined, key);
	try {
		const { remaining } = JSON.parse(bytes.toString("utf8"));
		if (Number.isSafeInteger(remaining) && remaining >= 0) return remaining;
	} catch {}
	throw new UnprocessableEntityException();
}
export async function vieNeuSpeech(id: string, text: string, key?: string) {
	const voice = await vieNeuVoice(id);
	if (key) {
		if (!(await vieNeuBalance(key)))
			throw new HttpException("VieNeu balance", 402);
		const bytes = await call(
			"/audio/speech",
			{
				model: "vieneu-v4",
				voice: voice.id,
				input: text,
				response_format: "wav",
			},
			key,
		);
		return BoardVoice.parse({ data: (await pcm(bytes)).toString("base64") });
	}
	const info = await metadata("/free");
	if (info?.sign_in_required === true) throw new ForbiddenException();
	const count = Array.from(text).length;
	const left = info?.remaining;
	if (
		info?.available !== true ||
		info.sign_in_required !== false ||
		!Number.isSafeInteger(left?.characters) ||
		left.characters < count ||
		!Number.isSafeInteger(left?.requests) ||
		left.requests < 1 ||
		!Number.isSafeInteger(info?.limits?.characters_per_request) ||
		info.limits.characters_per_request < count
	)
		throw new HttpException("Quota", 429);
	const bytes = await call("/free/audio/speech", {
		input: text,
		voice: voice.id,
		response_format: "wav",
	});
	const audio = await pcm(bytes);
	return BoardVoice.parse({ data: audio.toString("base64") });
}

// VieNeu publishes the sample on each public voice page, separately from TTS.
// Accept only the known same-site sample path, never an arbitrary media URL.
export async function vieNeuSample(id: string) {
	const voice = await vieNeuVoice(id);
	const html = (await call({ publicPath: "/giong-doc/" + voice.id })).toString(
		"utf8",
	);
	const path =
		/<audio\b[^>]*\bsrc=["'](\/api\/tts\/voices\/[a-f0-9]{24}\/sample(?:\?v=\d{1,20})?)["']/i.exec(
			html,
		)?.[1];
	if (!path) throw new UnprocessableEntityException();
	const audio = await pcm(await call({ publicPath: path }), "mp3");
	return BoardVoice.parse({ data: audio.toString("base64") });
}
