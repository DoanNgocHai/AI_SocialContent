import { createHash } from "node:crypto";
import {
	ConflictException,
	ForbiddenException,
	HttpException,
	Inject,
	Injectable,
	ServiceUnavailableException,
	UnprocessableEntityException,
} from "@nestjs/common";
import {
	BoardVoice,
	ProductionRules,
	type SpeechAction,
	SpeechRoute,
	speechProvider,
	type SpeechPreview,
	SpeechSettings,
	type SpeechShot,
} from "@ns/contracts";
import { Infrastructure } from "../../infrastructure/infrastructure.module.js";
import { open, seal } from "../facebook/meta.js";
import { Providers, vault } from "./providers.js";
import { allowed, slots } from "./quota.js";

import { vieNeuBalance, vieNeuVoice, vieNeuSpeech } from "./vieneu.js";

// Existing encrypted workspace speech record also retains the ElevenLabs defaults.
const provider = "elevenlabs";
function quota(): never {
	throw new HttpException("Quota", 429);
}
async function call(key: string, path: string, body?: object) {
	try {
		const res = await fetch("https://api.elevenlabs.io" + path, {
			method: body ? "POST" : "GET",
			headers: { "xi-api-key": key, "Content-Type": "application/json" },
			body: body ? JSON.stringify(body) : undefined,
			redirect: "error",
			signal: AbortSignal.timeout(body ? 60000 : 10000),
		});
		if (body && res.status === 402)
			throw new HttpException("VOICE_PAYMENT_REQUIRED", 402);
		if (res.status === 429) quota();
		if (!res.ok) throw new UnprocessableEntityException();
		return res;
	} catch (e) {
		if (e instanceof HttpException) throw e;
		throw new ServiceUnavailableException();
	}
}
export async function freeCredits(key: string) {
	const info = await (await call(key, "/v1/user/subscription"))
		.json()
		.catch(() => null);
	if (
		info?.tier !== "free" ||
		info.max_credit_limit_extension !== 0 ||
		info.can_extend_character_limit !== false ||
		info.allowed_to_extend_character_limit === true
	)
		throw new ForbiddenException();
	if (
		![info.character_limit, info.character_count].every(
			(x) => Number.isSafeInteger(x) && x >= 0,
		)
	)
		throw new UnprocessableEntityException();
	return Math.max(0, info.character_limit - info.character_count);
}
export async function synthesize(
	key: string,
	voiceId: string,
	model: string,
	text: string,
) {
	if ((await freeCredits(key)) < text.length) quota();
	const res = await call(
		key,
		"/v1/text-to-speech/" +
			encodeURIComponent(voiceId) +
			"?output_format=pcm_16000",
		{ text, model_id: model, language_code: "vi" },
	);
	const reader = res.body?.getReader();
	if (
		!reader ||
		!/^(audio\/|application\/octet-stream)/i.test(
			res.headers.get("content-type") ?? "",
		)
	)
		throw new UnprocessableEntityException();
	const chunks: Uint8Array[] = [];
	let size = 0;
	for (;;) {
		const { value, done } = await reader.read();
		if (done) break;
		size += value.length;
		if (size > 3840000) {
			await reader.cancel();
			throw new UnprocessableEntityException();
		}
		chunks.push(value);
	}
	if (size < 16000 || size % 2) throw new UnprocessableEntityException();
	return BoardVoice.parse({ data: Buffer.concat(chunks).toString("base64") });
}
function enabled() {
	return (
		allowed(
			process.env.STUDIO_API_ENABLED === "true" &&
				process.env.AI_COST_POLICY === "FREE_ONLY",
			0,
			Number(process.env.STUDIO_AI_LIMIT),
		) && Number(process.env.STUDIO_AI_LIMIT) > 0
	);
}
@Injectable()
export class SpeechService {
	constructor(
		@Inject(Infrastructure) private infra: Infrastructure,
		@Inject(Providers) private providers: Providers,
	) {}
	private async load(workspaceId: string) {
		const row = await this.infra.db.studioProvider.findUnique({
			where: { workspaceId_provider: { workspaceId, provider } },
		});
		const secret = vault();
		const aad = JSON.stringify(["speech-v1", workspaceId, provider]);
		let saved:
			| { vieKey?: string; key?: string; settings: SpeechSettings }
			| undefined;
		if (row?.credential) {
			if (!secret) throw new ServiceUnavailableException();
			saved = JSON.parse(open(secret, aad, row.credential));
		}
		const view = SpeechSettings.parse({
			...saved?.settings,
			revision: row?.revision ?? 0,
			saved: !!saved?.key,
			ready: !!saved?.key && enabled(),
			model: saved?.settings.model ?? "eleven_flash_v2_5",
			voices: saved?.settings.voices ?? [],
			voiceId: saved?.settings.voiceId ?? null,
			remaining: saved?.settings.remaining ?? null,
		});
		return { secret, aad, key: saved?.key, vieKey: saved?.vieKey, view };
	}
	async route(workspaceId: string) {
		const { view, vieKey } = await this.load(workspaceId);
		return SpeechRoute.parse({
			revision: view.revision,
			provider: view.vieNeu ? "vieneu" : "elevenlabs",
			vieNeuKey: vieKey ? true : undefined,
		});
	}
	async settings(
		actor: { id: string; userId: string },
		workspaceId: string,
		cmd?: SpeechAction,
	) {
		await this.providers.admin(actor.id, workspaceId);
		const { secret, aad, key, view, vieKey } = await this.load(workspaceId);
		if (!cmd) return view;
		if (cmd.revision !== view.revision) throw new ConflictException();
		let credential: string | null = null;
		if (!secret) throw new ServiceUnavailableException();
		if (cmd.action === "connectVieNeu" || cmd.action === "removeVieNeu") {
			const token =
				cmd.action === "connectVieNeu" ? (cmd.key ?? vieKey) : undefined;
			if (cmd.action === "connectVieNeu" && !token)
				throw new ConflictException();
			view.vieNeuBalance = token ? await vieNeuBalance(token) : undefined;
			if (key || token || view.vieNeu)
				credential = seal(
					secret,
					aad,
					JSON.stringify({ key, vieKey: token, settings: view }),
				);
		} else if (cmd.action === "select" && cmd.model === "vieneu-v4") {
			if (!enabled()) throw new ForbiddenException();
			const vieNeu = await vieNeuVoice(cmd.voiceId);
			credential = seal(
				secret,
				aad,
				JSON.stringify({ key, vieKey, settings: { ...view, vieNeu } }),
			);
		} else if (cmd.action === "remove") {
			if (view.vieNeu || vieKey)
				credential = seal(
					secret,
					aad,
					JSON.stringify({
						vieKey,
						settings: {
							vieNeu: view.vieNeu,
							vieNeuBalance: view.vieNeuBalance,
						},
					}),
				);
		} else {
			const token = cmd.action === "connect" ? (cmd.key ?? key) : key;
			if (!token) throw new ConflictException();
			if (cmd.action === "connect") {
				view.remaining = await freeCredits(token);
				const json = await (await call(token, "/v2/voices?page_size=100"))
					.json()
					.catch(() => null);
				if (!Array.isArray(json?.voices))
					throw new UnprocessableEntityException();
				view.voices = json.voices
					.flatMap(
						(v: { voice_id?: string; name?: string; category?: string }) =>
							typeof v?.name === "string" &&
							v.name.trim() &&
							typeof v.voice_id === "string" &&
							/^[a-zA-Z0-9_-]{1,100}$/.test(v.voice_id) &&
							!v.name.includes(token) &&
							!v.voice_id.includes(token)
								? [
										{
											id: v.voice_id,
											kind:
												v.category === "premade"
													? "premade"
													: v.category === "professional"
														? "professional"
														: "other",
											name: v.name.trim().slice(0, 120),
										},
									]
								: [],
					)
					.slice(0, 100)
					.sort(
						(a: { kind: string }, b: { kind: string }) =>
							Number(b.kind === "premade") - Number(a.kind === "premade"),
					);
				if (!view.voices.length) throw new UnprocessableEntityException();
				if (!view.voices.some((v) => v.id === view.voiceId))
					view.voiceId = view.voices[0].id;
			} else {
				if (!view.voices.some((v) => v.id === cmd.voiceId))
					throw new UnprocessableEntityException();
				delete view.vieNeu;
				if (cmd.model === "vieneu-v4") throw new UnprocessableEntityException();
				view.model = cmd.model;
				view.voiceId = cmd.voiceId;
			}
			credential = seal(
				secret,
				aad,
				JSON.stringify({
					vieKey,
					key: token,
					settings: SpeechSettings.parse(view),
				}),
			);
		}
		await this.providers.admin(actor.id, workspaceId);
		await this.infra.db.$transaction(async (tx) => {
			const data = {
				credential,
				revision: view.revision + 1,
				checkedAt: credential ? new Date() : null,
			};
			const changed = view.revision
				? await tx.studioProvider.updateMany({
						where: { workspaceId, provider, revision: view.revision },
						data,
					})
				: await tx.studioProvider.createMany({
						data: [{ workspaceId, provider, ...data }],
						skipDuplicates: true,
					});
			if (!changed.count) throw new ConflictException();
			await tx.auditEvent.create({
				data: {
					workspaceId,
					actorId: actor.userId,
					resourceId: cmd.action.endsWith("VieNeu") ? "vieneu" : provider,
					action: "ai.speech." + cmd.action,
				},
			});
		});
		return (await this.load(workspaceId)).view;
	}
	async speak(
		workspaceId: string,
		user: string,
		runId: string,
		text: string,
		skill?: ReturnType<typeof SpeechShot.parse>["skill"],
		selection?: ReturnType<typeof SpeechPreview.parse>["selection"],
		route?: SpeechRoute,
		confirmVieNeuTokens = false,
	) {
		const { view, key, vieKey } = await this.load(workspaceId);
		if (!enabled()) throw new ForbiddenException();
		if (selection && selection.revision !== view.revision)
			throw new ConflictException();
		let override: string | undefined;
		if (skill) {
			const row = await this.infra.db.videoSkillRevision.findFirst({
				where: { workspaceId, ...skill },
				select: { production: true },
			});
			if (!row) throw new ConflictException();
			override = row.production
				? ProductionRules.parse(row.production).voiceId
				: undefined;
		}
		const source = selection
			? selection.model === "vieneu-v4"
				? "vieneu"
				: "elevenlabs"
			: speechProvider(override, view.vieNeu ? "vieneu" : "elevenlabs");
		if (
			route &&
			(route.revision !== view.revision || route.provider !== source)
		)
			throw new ConflictException();
		// A legacy Studio tab only obtained permission for ElevenLabs.
		if (!route && !selection && source === "vieneu")
			throw new ConflictException();
		const authenticated = source === "vieneu" && !!vieKey && !selection;
		if (
			authenticated !== confirmVieNeuTokens ||
			(authenticated && !route?.vieNeuKey)
		)
			throw new ConflictException();
		const voice =
			selection?.voiceId ??
			override?.replace(/^vieneu:/, "") ??
			(source === "vieneu" ? view.vieNeu?.id : view.voiceId);
		const model =
			selection?.model ?? (source === "vieneu" ? "vieneu-v4" : view.model);
		if (!voice) throw new ConflictException();
		if (
			source === "elevenlabs" &&
			(!view.ready || !key || !view.voices.some((v) => v.id === voice))
		)
			throw new ConflictException();
		const ledger = slots(
			this.infra.redis,
			workspaceId,
			user,
			runId,
			"speech:" + workspaceId,
		);
		const state = await ledger.reserve(
			createHash("sha256")
				.update(JSON.stringify([source, view.revision, voice, model, text]))
				.digest("hex"),
			Number(process.env.STUDIO_AI_LIMIT),
		);
		if (state === "WAITING_QUOTA") quota();
		if (state !== "GO") throw new ConflictException();
		try {
			const result =
				source === "vieneu"
					? await vieNeuSpeech(voice, text, authenticated ? vieKey : undefined)
					: await synthesize(key ?? "", voice, model, text);
			if ((await this.load(workspaceId)).view.revision !== view.revision)
				throw new ConflictException();
			return result;
		} finally {
			await ledger.finish(JSON.stringify({ speech: true }));
		}
	}
}
