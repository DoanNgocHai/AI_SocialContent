import { z } from "zod";
import { VideoSkillRef } from "./video-skills.js";

const revision = z.int().nonnegative();
const voiceId = z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/);
export const speechSample = "Xin chào, đây là giọng đọc thử cho video của bạn.";
export const SpeechModel = z.enum(["eleven_flash_v2_5", "eleven_v3"]);
export const VieNeuVoice = z.strictObject({
	id: voiceId,
	name: z.string().trim().min(1).max(120),
	region: z.enum(["north", "central", "south"]).nullable(),
	gender: z.enum(["male", "female"]).nullable(),
	description: z.string().max(240),
});
export type VieNeuVoice = z.infer<typeof VieNeuVoice>;
export const VieNeuCatalog = z.strictObject({
	voices: z.array(VieNeuVoice).min(1).max(3000),
});
export const SpeechRoute = z.strictObject({
	revision,
	provider: z.enum(["elevenlabs", "vieneu"]),
	vieNeuKey: z.boolean().optional(),
});
export type SpeechRoute = z.infer<typeof SpeechRoute>;
export const speechProvider = (
	voiceId: string | undefined,
	fallback: SpeechRoute["provider"],
) =>
	voiceId
		? voiceId.startsWith("vieneu:")
			? "vieneu"
			: "elevenlabs"
		: fallback;
const SelectionModel = SpeechModel.or(z.literal("vieneu-v4"));
export const SpeechSettings = z.strictObject({
	revision,
	saved: z.boolean(),
	vieNeu: VieNeuVoice.optional(),
	vieNeuBalance: revision.optional(),
	ready: z.boolean(),
	voiceId: voiceId.nullable(),
	model: SpeechModel,
	remaining: z.int().nonnegative().nullable(),
	voices: z
		.array(
			z.strictObject({
				id: voiceId,
				kind: z.enum(["premade", "professional", "other"]).optional(),
				name: z.string().min(1).max(120),
			}),
		)
		.max(100),
});
export type SpeechSettings = z.infer<typeof SpeechSettings>;
export const SpeechAction = z.discriminatedUnion("action", [
	z.strictObject({
		action: z.literal("connectVieNeu"),
		revision,
		key: z
			.string()
			.trim()
			.regex(/^vn_[!-~]{12,253}$/)
			.optional(),
	}),
	z.strictObject({ action: z.literal("removeVieNeu"), revision }),
	z.strictObject({
		action: z.literal("connect"),
		revision,
		key: z
			.string()
			.trim()
			.regex(/^[!-~]{16,256}$/)
			.optional(),
	}),
	z.strictObject({
		action: z.literal("select"),
		revision,
		voiceId,
		model: SelectionModel,
	}),
	z.strictObject({ action: z.literal("remove"), revision }),
]);
export type SpeechAction = z.infer<typeof SpeechAction>;
export const SpeechRun = z.strictObject({
	consent: z.literal(true),
	runId: z.uuid(),
});
export const SpeechPreview = SpeechRun.extend({
	selection: z
		.strictObject({ voiceId, model: SelectionModel, revision })
		.optional(),
});
export const SpeechShot = SpeechRun.extend({
	skill: VideoSkillRef.optional(),
	route: SpeechRoute.optional(),
	confirmVieNeuTokens: z.literal(true).optional(),
	text: z.string().trim().min(1).max(600),
});
