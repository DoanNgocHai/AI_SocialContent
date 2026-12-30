import type { BoardShot, Storyboard } from "@ns/contracts";
import { defaultSkills } from "./video-skills";
export function empty(): BoardShot {
	return {
		id: crypto.randomUUID(),
		purpose: "",
		narration: "",
		visual: "",
		motion: "",
		transition: "",
		images: [],
		crop: 50,
		seconds: 10,
		verify: false,
		evidence: "",
		approved: false,
		locked: false,
	};
}
export function initial(topic: string, model: string): Storyboard {
	return {
		topic,
		audience: "",
		goal: "",
		style: "",
		choice: "",
		ideas: [],
		skills: defaultSkills(model),
		shots: [empty()],
	};
}
