import { z } from "zod";
import { PackId } from "./topic-skills.js";
import { CatalogId } from "./channels.js";

const hint = z.string().trim().max(160);
export const ProductionRules = z.strictObject({
	packId: PackId.optional(),
	cast: hint,
	setting: hint,
	camera: hint,
	motion: hint,
	delivery: hint,
	pace: z.union([z.literal(2), z.literal(4), z.literal(6), z.literal(8)]),
	voiceId: z
		.string()
		.regex(/^(?:vieneu:)?[a-zA-Z0-9_-]{1,100}$/)
		.optional(),
});
export type ProductionRules = z.infer<typeof ProductionRules>;
export const emptyRules: ProductionRules = {
	cast: "",
	setting: "",
	camera: "",
	motion: "",
	delivery: "",
	pace: 4,
};
export const visualRules = ProductionRules.pick({
	cast: true,
	setting: true,
	camera: true,
	motion: true,
});
export function productionBrief(rules?: ProductionRules) {
	if (!rules) return undefined;
	return {
		...visualRules.parse({
			cast: rules.cast,
			setting: rules.setting,
			camera: rules.camera,
			motion: rules.motion,
		}),
		delivery: rules.delivery,
	};
}
const instruction = z.string().trim().min(3).max(800);
export const VideoSkillRef = z.strictObject({
	skillId: z.uuid(),
	revision: z.int().positive(),
});
export const VideoSkill = VideoSkillRef.extend({
	name: z.string().trim().min(1).max(80),
	ideas: instruction,
	story: instruction,
	shot: instruction,
	production: ProductionRules.optional(),
});
export type VideoSkill = z.infer<typeof VideoSkill>;
export const VideoSkillAction = z.discriminatedUnion("action", [
	VideoSkill.extend({ action: z.literal("save") }),
	z.strictObject({
		action: z.literal("pin"),
		channelId: CatalogId,
		previous: VideoSkillRef.nullable(),
		target: VideoSkillRef.nullable(),
	}),
]);
export type VideoSkillAction = z.infer<typeof VideoSkillAction>;
export const VideoSkillLibrary = z.strictObject({
	editable: z.boolean(),
	skills: z.array(VideoSkill),
	channels: z.array(
		z.strictObject({
			id: CatalogId,
			name: z.string(),
			platform: z.string(),
			videoDefault: VideoSkillRef.nullable(),
		}),
	),
});
export type VideoSkillLibrary = z.infer<typeof VideoSkillLibrary>;
