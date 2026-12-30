import {
	rewritePrompts as instructions,
	type PlaygroundCommand,
	quickPrompt,
	type StudioCommand,
	type TopicSummary,
	StudioResult,
	StudioScript,
} from "@ns/contracts";
import { cloudImage, cloudText, type GenerationRoute } from "./providers.js";
import { createStoryboard } from "./storyboard.js";

const schema = {
	type: "object",
	required: ["caption", "hashtags", "scenes"],
	additionalProperties: false,
	properties: {
		caption: { type: "string", minLength: 3, maxLength: 320 },
		hashtags: {
			type: "array",
			minItems: 2,
			maxItems: 2,
			items: { type: "string", minLength: 2, maxLength: 36 },
		},
		scenes: {
			type: "array",
			minItems: 6,
			maxItems: 6,
			items: {
				type: "object",
				additionalProperties: false,
				required: ["subtitle", "english_image_prompt"],
				properties: {
					subtitle: { type: "string", minLength: 4, maxLength: 100 },
					english_image_prompt: {
						type: "string",
						minLength: 5,
						maxLength: 135,
					},
				},
			},
		},
	},
};
export async function generate(
	cmd: StudioCommand | ReturnType<typeof PlaygroundCommand.parse>,
	cloud?: GenerationRoute,
): Promise<{ result: StudioResult; tokens?: number; summary?: TopicSummary }> {
	if (
		!cloud ||
		cmd.model !== `${cloud.provider}:${cloud.model}` ||
		cmd.task === "voice"
	)
		throw Error("CLOUD_DISABLED");
	if (cmd.task === "creative") return createStoryboard(cmd, cloud);
	if (cmd.task === "image") return cloudImage(cloud, cmd.text);
	const model = cmd.model;
	const rewrite =
		cmd.task === "visual" || cmd.task === "motion" || cmd.task === "caption"
			? cmd.task
			: null;
	const res = await cloudText(
		cloud,
		rewrite ? instructions[rewrite] : quickPrompt,
		cmd.text,
		rewrite
			? {
					type: "object",
					required: ["text"],
					additionalProperties: false,
					properties: {
						text: {
							type: "string",
							minLength: 3,
							maxLength: rewrite === "visual" ? 135 : 600,
						},
					},
				}
			: schema,
	);
	if (!res.ok)
		return {
			result: {
				task: "error",
				reason: res.status === 429 ? "WAITING_QUOTA" : "UNAVAILABLE",
			},
		};

	const out = await res.json();
	try {
		if (rewrite) {
			const { text } = JSON.parse(out.choices[0].message.content);
			return {
				result: StudioResult.parse({ task: rewrite, model, text }),
				tokens: Number(out.usage?.total_tokens) || undefined,
			};
		}
		const { hashtags, scenes, ...draft } = JSON.parse(
			out.choices[0].message.content,
		);
		const tags = hashtags
			.map((tag: string) => tag.replace(/[^\p{L}\p{N}_]/gu, ""))
			.filter(Boolean);
		if (tags.length !== 2) throw Error();
		const parsed = StudioScript.parse({
			...draft,
			scenes: scenes.map(
				({
					subtitle,
					english_image_prompt,
				}: {
					subtitle: string;
					english_image_prompt: string;
				}) => ({ subtitle, prompt: english_image_prompt }),
			),
			caption: `${draft.caption}\n#${tags.join(" #")}`,
		});
		if (new Set(parsed.scenes.map((s) => s.subtitle)).size !== 6) throw Error();
		return {
			result: { task: "script", model, script: parsed },
			tokens: Number(out.usage?.total_tokens) || undefined,
		};
	} catch {
		return { result: { task: "error", reason: "INVALID_OUTPUT" } };
	}
}
