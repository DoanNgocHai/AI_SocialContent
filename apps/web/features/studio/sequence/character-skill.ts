// Shared by the single portrait and four-option Studio flows.
export const characterLook =
	"Original 2D cartoon. Match the character's own palette, silhouette, markings, outfit and line weight across scenes.";
export const shortPrefix = "2D full body, natural, no text: ";
export const variants = [
	"attentive",
	"confident",
	"playful",
	"thoughtful",
] as const;

export function portraitPrompt(
	appearance: string,
	series?: {
		name: string;
		look: string;
		cast: string;
		variant: (typeof variants)[number];
	},
) {
	return [
		"One original 2D cartoon character, full body, portrait 9:16, generous margins, plain ivory background. Clean contours, flat shadows. No text, logos or other characters.",
		"Keep the described anatomy, proportions, colors, markings and accessory sides. Natural three-quarter pose, balanced weight, grounded feet if present. Clear silhouette, separate limbs, visible joints, unobstructed face, coherent gaze. No added limbs or fused digits.",
		"Character: " + appearance.trim(),
		...(series
			? [
					"Name: " + series.name,
					series.look,
					series.cast,
					"Mood only: " + series.variant,
				]
			: []),
	]
		.filter(Boolean)
		.join("\n");
}

export const sheetPrompt = [
	"One 2D animation model sheet of exactly the reference character. Portrait 9:16, TWO columns and THREE equal rows. Six separate drawings, generous margins, plain ivory background. No text, frames, shadows or dividers.",
	"Keep proportions, anatomy, face, markings, outfit, colors, line weight and anatomical side of accessories. No mirrored details, missing or extra limbs.",
	"Row 1: full body FRONT and three-quarter. Row 2: full body true SIDE PROFILE and close-up laughing with eyes closed. Row 3: close-up surprised with mouth open and close-up thinking with gaze up.",
	"Align full bodies to the same scale and baseline within each row. For bipeds in the FRONT cell, show the neck, both feet apart and a clear gap between each relaxed arm and the torso. Keep loose accessories away from the joints. Keep the whole head in frame. Align pupils to one target where applicable. Only change view or expression.",
].join(" ");
