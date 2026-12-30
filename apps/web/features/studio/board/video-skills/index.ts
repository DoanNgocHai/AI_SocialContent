import { emptyRules, knowledgeStory, type PackId } from "@ns/contracts";
import type { Storyboard, VideoSkill } from "@ns/contracts";
import auto from "./auto";
import explain from "./explain";
import guide from "./guide";
import knowledge from "./knowledge";
import mystery from "./mystery";
import product from "./product";
import story from "./story";
export const packs = [auto, story, knowledge, explain, mystery, guide, product];
export const tasks = ["ideas", "story", "shot"] as const;
type Skills = Storyboard["skills"];
export function selectedPack(skills: Skills) {
	if (skills.production?.packId)
		return packs.find(
			(pack) => pack.production.packId === skills.production?.packId,
		);
	return packs.find((pack) =>
		tasks.every((key) => pack[key] === skills[key].instruction),
	);
}
export function preserveFormat(
	production: Skills["production"],
	story: string,
) {
	if (production?.packId || story !== knowledgeStory) return production;
	return { ...(production ?? emptyRules), packId: "knowledge@1" as PackId };
}
export function applyPack(
	pack: (typeof packs)[number] | VideoSkill,
	skills: Skills,
): Skills {
	return {
		production: preserveFormat(pack.production, pack.story),
		source:
			"skillId" in pack
				? { skillId: pack.skillId, revision: pack.revision }
				: undefined,
		ideas: { ...skills.ideas, instruction: pack.ideas },
		story: { ...skills.story, instruction: pack.story },
		shot: { ...skills.shot, instruction: pack.shot },
	};
}
export function defaultSkills(model: Skills["ideas"]["model"]): Skills {
	return {
		production: auto.production,
		ideas: { model, instruction: auto.ideas },
		story: { model, instruction: auto.story },
		shot: { model, instruction: auto.shot },
	};
}
