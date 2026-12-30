import type { Sequence, SequenceShot } from "@ns/contracts";
import { dew, usesTep } from "./tep-catalog";
// A template is a suggestion, never a replacement for an existing image.
export function suggest(plan: Sequence, s: SequenceShot) {
	const lead = plan.series?.characters?.[0];
	if (
		!usesTep(plan) ||
		!lead ||
		s.image ||
		(s.location?.trim() && !/^(sân thượng|rooftop)$/iu.test(s.location.trim()))
	)
		return;
	const id = dew.findIndex(
		([text, visual]) => s.narration === text && s.visual === visual,
	);
	const solo = s.characters?.length === 1 && s.characters[0] === lead.id;
	if (
		id >= 0 &&
		!s.motion.trim() &&
		(id === 6 || id === 7 ? s.characters?.length === 0 : solo)
	)
		return id;
	if (!solo) return;
	const cue = [s.visual.trim() || s.narration, s.motion.trim()]
		.join(" ")
		.trim();
	if (/suy nghĩ|trầm ngâm|thinks?/iu.test(cue)) return 14;
	if (/bất ngờ|ngạc nhiên|surprised/iu.test(cue)) return 15;
	if (/so sánh|compares?/iu.test(cue)) return 16;
	if (/chỉ tay|points? (at|to)/iu.test(cue)) return 17;
	if (/kính lúp|magnifying glass/iu.test(cue)) return 11;
	if (/nhảy cẫng|reo mừng|ăn mừng|jump(s)? for joy/iu.test(cue)) return 13;
	if (/giải thích|explains?|thuyết trình/iu.test(cue)) return 12;
	if (
		/thắc mắc|đặt câu hỏi|wonders?/iu.test(cue) ||
		(!s.motion.trim() && cue.endsWith("?"))
	)
		return 10;
}
