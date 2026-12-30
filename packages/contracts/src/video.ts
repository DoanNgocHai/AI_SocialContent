import { z } from "zod";
import { CatalogId } from "./channels.js";

// One JPEG and signed 16-bit little-endian mono voice at 16 kHz per scene.
const source = z.string().trim().min(1).max(160);
export const FilmScene = z.strictObject({
	subtitle: z
		.string()
		.trim()
		.min(1)
		.max(112)
		.refine((text) => !Array.from(text).some((c) => c.charCodeAt(0) < 32)),
	image: z.string().min(136).max(320000).base64(),
	voice: z.string().min(4268).max(426668).base64(),
	imageSource: source,
	voiceSource: source,
	motionHash: z
		.string()
		.regex(/^[a-f0-9]{64}$/)
		.optional(),
});
export type FilmScene = z.infer<typeof FilmScene>;
export const Film = z.strictObject({ scenes: z.array(FilmScene).length(6) });
export const FilmView = z.strictObject({
	scenes: z
		.array(
			FilmScene.extend({ motion: z.string().max(2666668).base64().optional() }),
		)
		.length(6),
});
export type Film = z.infer<typeof Film>;
export const filmManifest = (scenes: { subtitle: string }[]) =>
	scenes.map((scene, index) => ({
		ordinal: index + 1,
		startMs: index * 10000,
		durationMs: 10000,
		text: scene.subtitle,
	}));
export const VideoLibrary = z.strictObject({
	scope: z.enum(["WORKSPACE", "ACCESSIBLE"]),
	videos: z.array(
		z.strictObject({
			itemId: z.uuid(),
			version: z.int().positive(),
			title: z.string(),
			bytes: z.int().nonnegative(),
			channels: z.array(
				z.strictObject({
					slotId: z.uuid(),
					channelId: CatalogId,
					name: z.string(),
				}),
			),
		}),
	),
});
export type VideoLibrary = z.infer<typeof VideoLibrary>;
export const VideoTarget = z.strictObject({
	itemId: z.uuid(),
	version: z.int().positive(),
	channelId: CatalogId,
	at: z.iso.datetime(),
});
export const VideoJob = VideoTarget.extend({
	workspaceId: CatalogId,
	sessionId: CatalogId,
});
export type VideoJob = z.infer<typeof VideoJob>;
export const VideoTicket = z.object({ id: z.uuid() });
export const VideoStatus = z.object({
	state: z.enum(["waiting", "rendering", "ready", "failed"]),
	failedScenes: z.array(z.int().min(1).max(6)).min(1).max(6).optional(),
});

// Each paragraph starts a scene. Long paragraphs continue on another card.
export function storyboard(text: string) {
	const cards: string[] = [];
	for (const para of text.trim().split(/\r?\n+/)) {
		let lines: string[] = [],
			line = "";
		const flush = () => {
			if (line) {
				lines.push(line);
				line = "";
			}
			if (lines.length === 5) {
				cards.push(lines.join("\n"));
				lines = [];
			}
		};
		for (const word of para.trim().split(/\s+/u)) {
			for (const chunk of Array.from(word)
				.join("")
				.match(/.{1,20}/gu) ?? []) {
				if (Array.from(`${line} ${chunk}`).length > 20) flush();
				line = line ? `${line} ${chunk}` : chunk;
			}
		}
		flush();
		if (lines.length) cards.push(lines.join("\n"));
	}
	return cards.map((text, i) => ({
		text,
		startMs: i * 4000,
		durationMs: 4000,
	}));
}
