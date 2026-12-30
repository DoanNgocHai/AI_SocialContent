import {
	ConflictException,
	ForbiddenException,
	Inject,
	Injectable,
	ServiceUnavailableException,
	UnprocessableEntityException,
} from "@nestjs/common";
import {
	CloudId,
	type ModelProbe,
	ProbeResult,
	Provider,
	type ProviderAction,
	type ProviderView,
	probeableText,
	probeText,
	providerInstruction,
} from "@ns/contracts";
import { membership, type Prisma } from "@ns/database";
import { Infrastructure } from "../../infrastructure/infrastructure.module.js";
import { open, seal } from "../facebook/meta.js";
import { modelWindow, slots, usage } from "./quota.js";

const endpoints = {
	openai: "https://api.openai.com/v1",
	anthropic: "https://api.anthropic.com/v1",
	gemini: "https://generativelanguage.googleapis.com/v1beta",
};
export function vault() {
	const key = process.env.STUDIO_VAULT_KEY;
	return key && /^[a-f0-9]{64}$/.test(key) ? Buffer.from(key, "hex") : null;
}
function headers(provider: Provider, key: string): Record<string, string> {
	if (provider === "openai") return { Authorization: `Bearer ${key}` };
	if (provider === "anthropic")
		return { "x-api-key": key, "anthropic-version": "2023-06-01" };
	return { "x-goog-api-key": key };
}
export async function listModels(provider: Provider, key: string) {
	const res = await fetch(`${endpoints[provider]}/models`, {
		headers: headers(provider, key),
		redirect: "error",
		signal: AbortSignal.timeout(10000),
	});
	if (!res.ok) throw Error();
	const data = await res.json();
	const rows = provider === "gemini" ? data.models : data.data;
	const ids = new Set<string>();
	for (const row of rows) {
		const id =
			provider === "gemini" ? row.name?.replace(/^models\//, "") : row.id;
		if (typeof id !== "string" || id.includes(key)) continue;
		if (
			provider === "gemini" &&
			!row.supportedGenerationMethods?.includes("generateContent")
		)
			continue;
		if (
			!/^(gpt-|claude-|gemini-)/.test(id) ||
			/audio|tts|realtime|transcribe|embedding|robotics|live/.test(id)
		)
			continue;
		const parsed = CloudId.safeParse(`${provider}:${id}`);
		if (parsed.success) ids.add(parsed.data);
	}
	return [...ids].slice(0, 100);
}
type Connection = {
	workspaceId: string;
	revision: number;
	provider: string;
	models: string[];
	checkedAt: Date | null;
};
function available(row: Connection) {
	if (
		!row.checkedAt ||
		Date.now() - row.checkedAt.getTime() > 86400000 ||
		!vault() ||
		process.env.AI_COST_POLICY !== "FREE_ONLY"
	)
		return [];
	// Empty by default. Operator must verify a provider-side hard zero-spend cap.
	const free = new Set((process.env.STUDIO_VERIFIED_FREE ?? "").split(","));
	return row.models.filter(
		(id) =>
			(row.provider !== "gemini" || !!modelWindow(row.workspaceId, id)) &&
			free.has(`${row.workspaceId}:${row.revision}:${id}`) &&
			id.startsWith(`${row.provider}:`),
	);
}
function paidProbe(row: Connection) {
	return (
		row.provider === "openai" &&
		process.env.STUDIO_OPENAI_MANUAL_PROBE ===
			row.workspaceId + ":" + row.revision
	);
}
const fields = {
	workspaceId: true,
	provider: true,
	models: true,
	checkedAt: true,
	revision: true,
} as const;
export async function choices(
	tx: Prisma.TransactionClient,
	workspaceId: string,
) {
	const rows = await tx.studioProvider.findMany({
		where: { workspaceId },
		select: fields,
	});
	return rows.flatMap(available);
}
const context = (workspace: string, provider: string) =>
	JSON.stringify(["studio-v1", workspace, provider]);
@Injectable()
export class Providers {
	constructor(@Inject(Infrastructure) private infra: Infrastructure) {}
	async admin(session: string, workspaceId: string) {
		const member = await membership(this.infra.db, session, workspaceId);
		if (!member || !["OWNER", "ADMIN"].includes(member.role))
			throw new ForbiddenException();
		return member;
	}
	async view(session: string, workspaceId: string): Promise<ProviderView> {
		await this.admin(session, workspaceId);
		const rows = await this.infra.db.studioProvider.findMany({
			where: { workspaceId },
			select: { ...fields, credential: true },
		});
		const stats = await usage(this.infra.redis, workspaceId);
		return {
			vault: !!vault(),
			paidProbeRevision: rows.find(paidProbe)?.revision,
			...stats,
			cost: 0,
			providers: Provider.options.map((provider) => {
				const row = rows.find((x) => x.provider === provider);
				return {
					provider,
					saved: !!row?.credential,
					revision: row?.revision ?? 0,
					checkedAt: row?.checkedAt?.toISOString() ?? null,
					models: row?.models ?? [],
					available: row ? available(row) : [],
				};
			}),
		};
	}
	async change(
		session: string,
		workspaceId: string,
		cmd: ProviderAction,
		userId: string,
	) {
		const member = await this.admin(session, workspaceId);
		const { provider, revision } = cmd;
		const where = { workspaceId_provider: { workspaceId, provider } };
		const old = await this.infra.db.studioProvider.findUnique({ where });
		if ((old?.revision ?? 0) !== revision) throw new ConflictException();
		const key = vault();
		if (!key && cmd.action !== "remove")
			throw new ServiceUnavailableException();
		let credential: string | null = null;
		let models: string[] = [];
		let checkedAt: Date | null = null;
		if (cmd.action === "save" && key)
			credential = seal(key, context(workspaceId, provider), cmd.key);
		if (cmd.action === "check" && key) {
			if (!old?.credential) throw new ConflictException();
			credential = old.credential;
			try {
				models = await listModels(
					provider,
					open(key, context(workspaceId, provider), credential),
				);
				checkedAt = new Date();
			} catch {
				checkedAt = null;
			}
		}
		const actor = await this.admin(session, workspaceId);
		if (actor.membershipId !== member.membershipId)
			throw new ForbiddenException();
		// FREE_ONLY approval follows the credential, not the catalogue refresh.
		const data =
			cmd.action === "check"
				? { checkedAt, models }
				: { credential, checkedAt, models, revision: revision + 1 };
		await this.infra.db.$transaction(async (tx) => {
			const result = revision
				? await tx.studioProvider.updateMany({
						where: {
							workspaceId,
							provider,
							revision,
							...(cmd.action === "check" ? { checkedAt: old?.checkedAt } : {}),
						},
						data,
					})
				: await tx.studioProvider.createMany({
						data: [{ workspaceId, provider, ...data }],
						skipDuplicates: true,
					});
			if (!result.count) throw new ConflictException();
			await tx.auditEvent.create({
				data: {
					workspaceId,
					actorId: userId,
					resourceId: provider,
					action: `ai.${cmd.action}${cmd.action === "check" && !checkedAt ? "_failed" : ""}`,
				},
			});
		});
		if (cmd.action === "check" && !checkedAt)
			throw new UnprocessableEntityException();
		return this.view(session, workspaceId);
	}
	async probe(
		session: string,
		workspaceId: string,
		cmd: ModelProbe,
	): Promise<ProbeResult> {
		const actor = await this.admin(session, workspaceId);
		const [name, model] = cmd.model.split(":");
		const provider = Provider.parse(name);
		const limit = Number(process.env.STUDIO_AI_LIMIT);
		if (
			process.env.STUDIO_API_ENABLED !== "true" ||
			process.env.AI_COST_POLICY !== "FREE_ONLY" ||
			!Number.isSafeInteger(limit) ||
			limit < 1 ||
			limit > 1000 ||
			!probeableText(cmd.model)
		)
			throw new ForbiddenException();
		const row = await this.infra.db.studioProvider.findUnique({
			where: { workspaceId_provider: { workspaceId, provider } },
		});
		const key = vault();
		if (
			!row ||
			row.revision !== cmd.revision ||
			!row.checkedAt ||
			Date.now() - row.checkedAt.getTime() > 86400000
		)
			throw new ConflictException();
		const free = available(row).includes(cmd.model);
		if (
			!key ||
			!row.credential ||
			!row.models.includes(cmd.model) ||
			!(free
				? cmd.billing === "FREE_ONLY"
				: cmd.billing === "OPENAI_PAID_ONCE" && paidProbe(row))
		)
			throw new ForbiddenException();
		const token = open(key, context(workspaceId, provider), row.credential);
		const ledger = slots(
			this.infra.redis,
			workspaceId,
			"probe:" + actor.membershipId,
			cmd.runId,
			"probe:" + workspaceId,
		);
		const status = await ledger.reserve(
			JSON.stringify([cmd.model, cmd.revision, cmd.billing]),
			limit,
			cmd.model,
		);
		if (status === "CONFLICT") throw new ConflictException();
		if (status === "BUSY" || status === "WAITING_QUOTA")
			return { status: status === "BUSY" ? "BUSY" : "LIMIT", ms: 0 };
		if (status !== "GO") return ProbeResult.parse(JSON.parse(status));
		const start = Date.now();
		const output = await probeOnce(provider, model, token);
		const reply = ProbeResult.parse({ ...output, ms: Date.now() - start });
		await ledger.finish(JSON.stringify(reply), reply.tokens);
		return reply;
	}
	async resolve(workspaceId: string, id: string) {
		const [name, model] = CloudId.parse(id).split(":");
		const provider = Provider.parse(name);
		const row = await this.infra.db.studioProvider.findUnique({
			where: { workspaceId_provider: { workspaceId, provider } },
		});
		const key = vault();
		if (!key || !row?.credential || !available(row).includes(id))
			throw new ForbiddenException();
		return {
			provider,
			model,
			key: open(key, context(workspaceId, provider), row.credential),
		};
	}
}
export type GenerationRoute = Awaited<ReturnType<Providers["resolve"]>> & {
	beforeSend?: (body: unknown) => Promise<void>;
};
export async function cloudImage(route: GenerationRoute, prompt: string) {
	const { provider, key, model } = route;
	if (provider === "anthropic") throw Error("Unsupported image provider");
	const google = provider === "gemini";
	const path = google
		? `/models/${model}:generateContent`
		: "/images/generations";
	const body = google
		? {
				contents: [{ role: "user", parts: [{ text: prompt }] }],
				generationConfig: {
					responseModalities: ["IMAGE"],
					imageConfig: { aspectRatio: "9:16" },
				},
			}
		: { model, prompt, n: 1, size: "1024x1536", output_format: "jpeg" };
	await route.beforeSend?.(body);
	const response = await fetch(endpoints[provider] + path, {
		method: "POST",
		redirect: "error",
		signal: AbortSignal.timeout(150000),
		headers: { ...headers(provider, key), "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});
	if (!response.ok)
		return {
			result: {
				task: "error",
				reason: response.status === 429 ? "WAITING_QUOTA" : "UNAVAILABLE",
			},
		} as const;
	const json = await response.json();
	const part = google
		? json.candidates?.[0]?.content?.parts?.find(
				(item: { inlineData?: unknown }) => item.inlineData,
			)?.inlineData
		: null;
	const data = google ? part?.data : json.data?.[0]?.b64_json;
	const mime = google ? part?.mimeType : "image/jpeg";
	if (
		typeof data !== "string" ||
		!mime ||
		!(
			(mime === "image/png" && data.startsWith("iVBOR")) ||
			(mime === "image/jpeg" && data.startsWith("/9j/")) ||
			(mime === "image/webp" && data.startsWith("UklGR"))
		)
	)
		return { result: { task: "error", reason: "INVALID_OUTPUT" } } as const;
	return {
		result: {
			task: "image" as const,
			model: `${provider}:${model}`,
			mime,
			data,
		},
		tokens: google
			? json.usageMetadata?.totalTokenCount
			: json.usage?.total_tokens,
	};
}
export async function cloudText(
	route: GenerationRoute,
	system: string,
	text: string,
	schema: unknown,
	maxTokens = 2000,
) {
	const { provider, model, key } = route;
	const instruction = providerInstruction(provider, system, schema);
	const messages = [{ role: "user", content: text }];
	const [path, body] =
		provider === "anthropic"
			? [
					"/messages",
					{ model, system: instruction, messages, max_tokens: maxTokens },
				]
			: provider === "gemini"
				? [
						`/models/${model}:generateContent`,
						{
							systemInstruction: { parts: [{ text: instruction }] },
							contents: [{ role: "user", parts: [{ text }] }],
							generationConfig: {
								responseMimeType: "application/json",
								...([
									"gemini-3.6-flash",
									"gemini-3.8-flash",
									"gemini-4-hydrogen",
									"gemini-helium",
								].includes(model)
									? { thinkingConfig: { thinkingLevel: "low" } }
									: {}),
								maxOutputTokens: maxTokens,
							},
						},
					]
				: [
						"/chat/completions",
						{
							model,
							store: false,
							messages: [{ role: "system", content: instruction }, ...messages],
							response_format: { type: "json_object" },
							max_completion_tokens: maxTokens,
						},
					];
	await route.beforeSend?.(body);
	const res = await fetch(endpoints[provider] + path, {
		method: "POST",
		headers: { ...headers(provider, key), "Content-Type": "application/json" },
		body: JSON.stringify(body),
		redirect: "error",
		signal: AbortSignal.timeout(90000),
	});
	if (!res.ok) return res;
	const out = await res.json();
	if (provider === "openai") return Response.json(out);
	const content =
		provider === "anthropic"
			? out.content.find((part: { type: string }) => part.type === "text")?.text
			: out.candidates?.[0]?.content?.parts?.find(
					(p: { thought?: boolean; text?: string }) => !p.thought && p.text,
				)?.text;
	const total_tokens =
		provider === "anthropic"
			? out.usage.input_tokens + out.usage.output_tokens
			: out.usageMetadata?.totalTokenCount;
	return Response.json({
		choices: [{ message: { content } }],
		usage: { total_tokens },
	});
}

async function probeOnce(
	provider: Provider,
	model: string,
	key: string,
): Promise<Omit<ProbeResult, "ms">> {
	const messages = [{ role: "user", content: probeText }];
	const [path, body] =
		provider === "openai"
			? [
					"/chat/completions",
					{ model, store: false, messages, max_completion_tokens: 128 },
				]
			: provider === "gemini"
				? [
						"/models/" + model + ":generateContent",
						{
							contents: [{ role: "user", parts: [{ text: probeText }] }],
							generationConfig: { maxOutputTokens: 128 },
						},
					]
				: ["/messages", { model, messages, max_tokens: 128 }];
	const signal = AbortSignal.timeout(30000);
	try {
		const res = await fetch(endpoints[provider] + path, {
			method: "POST",
			redirect: "error",
			headers: {
				...headers(provider, key),
				"Content-Type": "application/json",
			},
			body: JSON.stringify(body),
			signal,
		});
		const http = res.status;
		const data = await res.json().catch(() => null);
		if (!res.ok) {
			const code = data?.error?.code;
			const status =
				http === 401
					? "INVALID_KEY"
					: http === 402 ||
							code === "insufficient_quota" ||
							code === "billing_hard_limit_reached"
						? "BILLING"
						: http === 403
							? "DENIED"
							: http === 404 ||
									code === "model_not_found" ||
									code === "unsupported_model"
								? "UNSUPPORTED"
								: http === 429
									? "LIMIT"
									: http >= 500
										? "UNAVAILABLE"
										: "REJECTED";
			return { http, status };
		}
		const text =
			provider === "openai"
				? data?.choices?.[0]?.message?.content
				: provider === "gemini"
					? data?.candidates?.[0]?.content?.parts?.find(
							(p: { thought?: boolean; text?: string }) => !p.thought && p.text,
						)?.text
					: data?.content?.find((p: { type: string }) => p.type === "text")
							?.text;
		const tokens =
			data?.usage?.total_tokens ??
			data?.usageMetadata?.totalTokenCount ??
			data?.usage?.input_tokens + data?.usage?.output_tokens;
		return {
			http,
			status: typeof text === "string" && text.trim() ? "OK" : "EMPTY",
			tokens: Number.isSafeInteger(tokens) && tokens >= 0 ? tokens : undefined,
		};
	} catch {
		return { status: signal.aborted ? "TIMEOUT" : "UNAVAILABLE" };
	}
}
