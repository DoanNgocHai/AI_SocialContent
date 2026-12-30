import { z } from "zod";
import {
	DraftReview,
	ResearchLinks,
	TopicBrief,
	TopicOutput,
} from "./sequence.js";
import { ShotPlan } from "./shot-plan.js";
import { PackId } from "./topic-skills.js";
import { VideoSkillRef } from "./video-skills.js";

export const EditorialStart = z.strictObject({
	runId: z.uuid(),
	revision: z.int().nonnegative(),
	consent: z.literal(true),
	research: z.literal("multi@1"),
	instruction: z.string().min(3).max(800),
	packId: PackId.optional(),
	skillRef: VideoSkillRef.optional(),
	brief: TopicBrief,
});
export type EditorialStart = z.infer<typeof EditorialStart>;
export const EditorialState = z.enum([
	"QUEUED",
	"RESEARCH",
	"WRITING",
	"REVIEWING",
	"REVISING",
	"PAUSED",
	"DRAFT",
	"INSUFFICIENT",
	"FAILED",
	"EXPIRED",
	"SUCCEEDED",
]);
export const EditorialPreview = z.strictObject({
	output: TopicOutput,
	direction: ShotPlan.optional(),
	review: DraftReview,
});
export const editorialQuotaMessages = {
	CODEX_PLAN:
		"Codex đang dùng gói chưa hỗ trợ. Chọn Free, Plus, Pro hoặc Team.",
	CODEX_CREDITS:
		"Codex chưa xác nhận chế độ không dùng credit bổ sung. Studio đã dừng để tránh phát sinh phí.",
	CODEX_SHORT:
		"Codex còn tối đa 5% hạn mức ngắn hạn. Chờ đặt lại rồi tiếp tục.",
	CODEX_WEEK: "Codex còn tối đa 5% hạn mức tuần. Chờ đặt lại rồi tiếp tục.",
	CODEX_CHECK:
		"Không đọc được hạn mức Codex. Kiểm tra CLI và phiên ChatGPT trong Cài đặt AI.",
	AGY_CHECK:
		"Không đọc được hạn mức Antigravity. Kiểm tra CLI và phiên Google trong Cài đặt AI.",
	AGY_WEEK: "Antigravity còn dưới 10% hạn mức tuần. Chờ đặt lại rồi tiếp tục.",
	CODEX_LOGIN:
		"Codex chưa xác nhận đăng nhập. Mở Cài đặt AI → Tài khoản CLI để kiểm tra.",
	AGY_LOGIN:
		"Antigravity chưa xác nhận đăng nhập. Mở Cài đặt AI → Tài khoản CLI để kiểm tra.",
} as const;
export const EditorialStatus = z.strictObject({
	online: z.boolean(),
	revision: z.int().nonnegative().optional(),
	topic: z.string().max(2000).optional(),
	runId: z.uuid().optional(),
	state: EditorialState.optional(),
	round: z.int().min(0).max(2).optional(),
	output: TopicOutput.optional(),
	draft: EditorialPreview.optional(),
	direction: ShotPlan.optional(),
	sources: ResearchLinks.optional(),
	reason: z
		.enum([
			"LIMIT",
			...(Object.keys(
				editorialQuotaMessages,
			) as (keyof typeof editorialQuotaMessages)[]),
			"USER",
			"NO_SOURCE",
			"REVIEW",
			"NO_SUPPORT",
			"CONFLICT",
			"DEPENDENT",
			"CITATIONS",
			"UNCHANGED",
			"HOOK",
			"SCRIPT",
			"TIMEOUT",
			"INVALID",
		])
		.optional(),
});
export const EditorialVerdict = z.strictObject({
	digest: z.string().regex(/^[0-9a-f]{64}$/),
	scores: z.array(z.int().min(0).max(10)).length(3),
	answer: z.string().trim().min(3).max(400),
	comparison: z.enum(["AGREE", "CONFLICT", "DEPENDENT", "UNCLEAR", "FICTION"]),
	facts: z.enum(["SUPPORTED", "FICTION", "REVISE", "INSUFFICIENT"]),
	evidence: z
		.array(
			z.strictObject({
				source: z.int().min(1).max(3),
				line: z.int().min(1).max(24),
				quote: z.string().trim().min(12).max(250),
			}),
		)
		.max(12),
	issues: z
		.array(
			z.strictObject({
				line: z.int().min(1).max(24),
				kind: z.enum(["HOOK", "FACT", "SCRIPT"]),
				fix: z.string().trim().min(4).max(400),
			}),
		)
		.max(8),
});
export const editorialHostKey = (workspaceId: string) =>
	`editorial:multi:host:${workspaceId}`;
export const editorialJobKey = (
	workspaceId: string,
	actorId: string,
	runId: string,
) => ["editorial", "v2", workspaceId, actorId, runId].join(":");
export const editorialModel = "local:codex-agy-multi";
