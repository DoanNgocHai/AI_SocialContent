import { z } from "zod";
import { VideoSkill, VideoSkillRef } from "./video-skills.js";
import { TopicRoute } from "./topic-skills.js";

const text = z.string().trim().min(1).max(500);
const domain = TopicRoute.shape.domain;
const scope = z.strictObject({ workspaceId: text, channelId: text, domain });
export const EvolutionScope = scope.extend({ base: VideoSkill });
export type EvolutionScope = z.infer<typeof EvolutionScope>;
export const FeedbackCode = z.enum([
	"WAITING_QUOTA",
	"UNAVAILABLE",
	"MODEL",
	"MISSING_SOURCE",
	"FACT",
	"RIGHTS",
	"CHANNEL_STYLE",
	"PERSONAL",
	"UNKNOWN",
	"UNANSWERED_HOOK",
	"UNSUPPORTED_INFERENCE",
	"REPEATED_FRAME",
	"BROKEN_CONTINUITY",
]);
export type FeedbackCode = z.infer<typeof FeedbackCode>;
export const SkillFeedback = scope.extend({
	skill: VideoSkillRef,
	runId: z.uuid(),
	itemId: z.uuid(),
	topic: text,
	code: FeedbackCode,
	confirmed: z.boolean(),
});
export type SkillFeedback = z.infer<typeof SkillFeedback>;
export const Experiment = z.strictObject({
	editor: text,
	model: text,
	settingsDigest: z.string().regex(/^[0-9a-f]{64}$/),
	minWins: z.int().min(1).max(30),
	maxLosses: z.int().min(0).max(30),
	cases: z
		.array(
			z.strictObject({
				topic: text,
				domain,
				sourceDigest: z.string().regex(/^[0-9a-f]{64}$/),
			}),
		)
		.min(3)
		.max(40),
});
export type Experiment = z.infer<typeof Experiment>;
export const BlindBallot = z.strictObject({
	round: z.uuid(),
	votes: z
		.array(
			z.strictObject({
				card: z.uuid(),
				choice: z.enum(["A", "B", "TIE"]),
				reason: text,
				critical: z.enum(["NONE", "A", "B", "BOTH"]),
			}),
		)
		.min(1)
		.max(40),
});
export const SampleOutput = z.string().trim().min(3).max(16000);
