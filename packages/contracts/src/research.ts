import { z } from "zod";
import { PackId } from "./topic-skills.js";
import { VideoSkillRef } from "./video-skills.js";

const id = z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/);
const line = z.string().trim().min(1).max(500);
const unique = (rows: { id: string }[]) =>
	new Set(rows.map((r) => r.id)).size === rows.length;
const refs = z
	.array(id)
	.max(20)
	.refine((xs) => new Set(xs).size === xs.length);

// Runner-owned context. Never parse this from the researcher's response.
export const ResearchContext = z.strictObject({
	workspaceId: id,
	itemId: z.uuid(),
	runId: z.uuid(),
	revision: z.int().positive(),
	packId: PackId,
	skillRef: VideoSkillRef.optional(),
	researcher: id,
	topic: z.string().trim().min(2).max(2000),
	audience: line,
	goal: line,
});
export type ResearchContext = z.infer<typeof ResearchContext>;

export const ResearchLibrary = z
	.array(
		z.strictObject({
			id,
			origin: id,
			url: z
				.url({ protocol: /^https$/ })
				.max(2048)
				.refine((s) => {
					const u = new URL(s);
					return !u.username && !u.password;
				}),
			retrievedAt: z.iso.datetime(),
			publishedOn: z.iso.date().nullable(),
			kind: z.enum(["DOCUMENT", "SNIPPET"]),
			passages: z
				.array(
					z.strictObject({
						id,
						locator: line,
						text: z.string().trim().min(1).max(2000),
					}),
				)
				.min(1)
				.max(100)
				.refine(unique),
		}),
	)
	.max(50)
	.refine(unique);
export type ResearchLibrary = z.infer<typeof ResearchLibrary>;

// The model may point at a passage. It cannot provide its own quotes or provenance.
export const ResearchProposal = z.strictObject({
	assumptions: z.array(line).max(10),
	misconception: line,
	questions: z
		.array(z.strictObject({ id, question: line, criterion: line }))
		.min(2)
		.max(8)
		.refine(unique),
	claims: z
		.array(
			z.strictObject({
				id,
				statement: line,
				scope: line,
				answers: refs,
				disputed: z.boolean(),
				support: z.array(z.strictObject({ document: id, passage: id })).max(12),
				counter: z.array(z.strictObject({ document: id, passage: id })).max(12),
				limits: line,
				reconciliation: line.optional(),
			}),
		)
		.max(30)
		.refine(unique),
});
export type ResearchProposal = z.infer<typeof ResearchProposal>;

export const ResearchReview = z.strictObject({
	digest: z.string().regex(/^[0-9a-f]{64}$/),
	reviewer: id,
	verdicts: z
		.array(
			z.strictObject({
				id,
				verdict: z.enum(["SUPPORTED", "DISPUTED", "REJECTED"]),
				reason: line,
			}),
		)
		.max(30)
		.refine(unique),
});
export type ResearchReview = z.infer<typeof ResearchReview>;

export const researchFocus = {
	science:
		"Biến nào thay đổi, cơ chế nào nối nguyên nhân với kết quả và khi nào cơ chế không áp dụng?",
	psychology:
		"Đã quan sát ai, đo bằng cách nào và có cách giải thích khác không?",
	economy: "Các số liệu cùng kỳ, địa bàn, đơn vị và mẫu số chưa?",
	history:
		"Tư liệu đương thời nào xác nhận mốc thời gian và hành động của nhân vật?",
	practice: "Đầu vào, thứ tự thao tác, dấu hiệu đạt và lỗi thường gặp là gì?",
	general: "Quan sát nào được ghi nhận trực tiếp và điều gì chưa thể suy ra?",
};
