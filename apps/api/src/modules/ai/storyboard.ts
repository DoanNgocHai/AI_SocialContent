import {
	CreativeOutput,
	creativePrompt,
	creativeSchema,
	materialize,
	pitchKeys,
	SequenceInput,
	SequenceOutput,
	type StudioCommand,
	type StudioResult,
	sequenceSchema,
	sequenceSystem,
	type TopicSummary,
	topicRequest,
} from "@ns/contracts";
import { cloudText, type GenerationRoute } from "./providers.js";

type Command = Extract<StudioCommand, { task: "creative" }>;
export async function createStoryboard(
	cmd: Command,
	cloud?: GenerationRoute,
): Promise<{ result: StudioResult; tokens?: number; summary?: TopicSummary }> {
	const { mode, model, instruction, text } = cmd;
	if (!cloud || model !== `${cloud.provider}:${cloud.model}`)
		throw Error("Invalid route");
	const ideas = mode === "ideas";
	const count = ideas ? 3 : mode === "shot" ? 1 : cmd.count;
	const sequence = mode === "sequence";
	let topic: ReturnType<typeof topicRequest> | undefined;
	let schema: unknown;
	let curious = false;
	try {
		if (mode === "topic") {
			topic = topicRequest(cmd.packId, instruction, JSON.parse(text));
			schema = topic.schema;
		} else if (mode === "sequence") {
			curious = !!SequenceInput.parse(JSON.parse(text)).series?.curious;
			schema = sequenceSchema;
		} else schema = creativeSchema(mode, count);
	} catch {
		return { result: { task: "error", reason: "INVALID_OUTPUT" } };
	}
	const system = topic
		? topic.system
		: sequence
			? sequenceSystem(instruction, curious)
			: creativePrompt(instruction, ideas, count);
	const res = await cloudText(
		cloud,
		system,
		topic?.text ?? text,
		schema,
		sequence || topic
			? 8000
			: ideas
				? 2200
				: mode === "shot"
					? 1200
					: 2800 + count * 600,
	);
	if (!res.ok)
		return {
			result: {
				task: "error",
				reason: res.status === 429 ? "WAITING_QUOTA" : "UNAVAILABLE",
			},
		};
	const data = await res.json();
	const tokens = Number(data.usage?.total_tokens) || undefined;
	try {
		const value = JSON.parse(data.choices[0].message.content);
		if (topic) {
			const { output, summary } = topic.parse(value);
			return { result: { task: "creative", model, output }, tokens, summary };
		}
		if (sequence) {
			const output = SequenceOutput.parse({ ...value, mode });
			materialize(text, output);
			return { result: { task: "creative", model, output }, tokens };
		}
		const output = CreativeOutput.parse(
			ideas
				? {
						mode,
						ideas: pitchKeys.map((k) => value[k]),
						recommended: pitchKeys.findIndex((k) => k === value.recommended),
						rationale: value.rationale,
					}
				: {
						mode,
						...(mode === "story"
							? {
									coverage: value.coverage,
									continuity: value.continuity,
									publication: value.publication,
								}
							: {}),
						shots: value.shots.map(
							({
								loi_doc,
								muc_dich,
								chi_tiet_moi,
								chuyen_canh,
								...rest
							}: Record<string, string>) => ({
								...rest,
								transition: chuyen_canh,
								...(mode === "story"
									? {
											narration: loi_doc,
											purpose: muc_dich,
											reveal: chi_tiet_moi,
										}
									: {}),
							}),
						),
					},
		);
		if (output.mode === "sequence" || output.mode === "topic") throw Error();
		const distinct = (xs: string[]) =>
			new Set(xs.map((x) => x.trim().toLowerCase().replace(/\s+/g, " ")))
				.size === xs.length;
		if (
			output.mode === "ideas"
				? !distinct(output.ideas)
				: output.shots.length !== count ||
					!distinct(output.shots.map((s) => s.visual)) ||
					(output.mode === "story" &&
						(!distinct(output.shots.map((s) => s.narration)) ||
							!distinct(output.publication.titles)))
		)
			throw Error();
		return { result: { task: "creative", model, output }, tokens };
	} catch {
		return { result: { task: "error", reason: "INVALID_OUTPUT" }, tokens };
	}
}
