import type { Sequence } from "@ns/contracts";
export const tepDigest =
	"22afb3667c43605899c80851c8aa30dedc5cc094728006afd9a9ebcb395b7882";
export function usesTep(plan: Sequence) {
	return (
		plan.series?.curious && plan.series.characters?.[0]?.portrait === tepDigest
	);
}
// Public IDs are filenames. Never renumber existing entries.
export const catalog = [
	{ id: 0, title: "Cốc bị thủng?" },
	{ id: 1, title: "Giọt nước bên ngoài" },
	{ id: 2, title: "Hai lọ đậy kín" },
	{ id: 3, title: "Làm lạnh một lọ" },
	{ id: 4, title: "Nước đọng trên lọ lạnh" },
	{ id: 5, title: "Hơi nước trong không khí" },
	{ id: 6, title: "Lớp không khí lạnh đi" },
	{ id: 7, title: "Hơi nước ngưng tụ" },
	{ id: 8, title: "Nước từ không khí" },
	{ id: 9, title: "Đế lót cốc" },
	{ id: 10, title: "Đặt câu hỏi" },
	{ id: 11, title: "Quan sát bằng kính lúp" },
	{ id: 12, title: "Giải thích" },
	{ id: 13, title: "Vui mừng" },
	{ id: 14, title: "Suy nghĩ" },
	{ id: 15, title: "Bất ngờ" },
	{ id: 16, title: "So sánh" },
	{ id: 17, title: "Chỉ tay" },
] as const;
export const titles: Readonly<Record<number, string>> = Object.fromEntries(
	catalog.map(({ id, title }) => [id, title]),
);
// A saved board keeps only content digests. Unknown clips may also be manual uploads.
export const tepClips = new Set([
	"4fce135c66334aec15437abfaa280b494192f454fbc59c37b8a7c58b6f1d490b",
	"b1a83a78a9821cd8b9314f989dff0ec9f4a1b55a67ee6e96944f112371a52fcb",
	"e764b56521b29d2d5710840c4ebbe4366b8c58f9a3cc5c598fb30aed5cd5cc13",
	"50ae3ace5d0e34a8ada96509dc35e63f2c6d698a53317411fe86d8b5429bd560",
	"3e3276a41a4e72e59a2e85c80aaa09ffa4c84b993722ff67143fbca8f1226aeb",
	"c11554305b12112694839141377dc30be82c4840db7a2fa7e3b2574218b02bba",
	"145060f8d271f9452bad0a11e45a13a37630cdd9a4c71df9effa9fd231ec0dfa",
	"e57051f9291a4462db2a3b65a535fba3fe17782d5fe26d0b46bd6bb0f8b64ab4",
	"4ddce4844e097a963c70bc61e10eccc77b52fe07b8d35bd76ef6e8e2155a5ffe",
	"749adfc57e9d8eb27e0ec232cde0267089d3fa14377a923a2f1eeb8ca62dc53d",
	"211aef7782b32f96535cf7f34580efcce0914a58f2f304e043611b29f9ade772",
	"904da84830a5a3ddd6a783e4191c689933165e310c975864bf1bee857f46fc51",
	"7f165d72a879aeb44fddf863d0e7f9d0cff1faf875417fa4fb791639067bfdf9",
	"e7496db9c21cf0e821a32c038444ab90621e50779892580ae712198576e80ad4",
	"9c3723cb5d1670a068c856fa830b0b44091a8648281ba1dd442a9a469637b7a2",
	"9ed6ccf1266fefeeaeca7f80f62eb3927e43c25382b03d632676a2e693081ce2",
	"1205a76390af7ed76761450f5b31426eb1d4e9351e42d772fc59f88984a03392",
	"74e3e42c47ceac78d37dae1e8b0322c0b4b2a4b5962f62109d494c850bf9771f",
]);
export const dew = [
	[
		"Ủa, cốc bị thủng à? Tép vừa lau khô mà!",
		"Tép nghiêng đầu thắc mắc bên cốc nước đá trên bàn.",
		2640,
	],
	[
		"Nhìn kỹ nhé. Giọt nước này nằm ở mặt ngoài.",
		"Tép nhìn cận cảnh một giọt nước trượt xuống mặt ngoài cốc.",
		2560,
	],
	[
		"Tép có cách thử đây! Hai lọ khô, đều đậy kín. Bên trong chẳng có giọt nước nào.",
		"Tép đứng giữa hai lọ thủy tinh rỗng có nắp vàng và xanh.",
		4290,
	],
	[
		"Tép chỉ làm lạnh lọ bên phải. Đợi một chút xem sao.",
		"Tép làm lạnh lọ nắp xanh bên phải, lọ trái giữ nguyên.",
		3110,
	],
	[
		"Ơ kìa! Chỉ lọ lạnh mới đọng nước. Vậy nước từ đâu ra?",
		"Tép phát hiện giọt nước chỉ xuất hiện bên ngoài lọ nắp xanh.",
		3000,
	],
	[
		"Thủ phạm ở ngay quanh mình. Trong không khí có hơi nước mà mắt mình không nhìn thấy.",
		"Tép soi kính lúp, các chấm sáng minh họa hơi nước trong không khí.",
		3920,
	],
	[
		"Gặp thành lọ lạnh, lớp không khí sát bên cũng lạnh đi.",
		"Sơ đồ cận cảnh không khí tiếp xúc mặt ngoài cốc lạnh.",
		2920,
	],
	[
		"Khi đủ lạnh, hơi nước ngưng tụ thành những giọt nước li ti.",
		"Sơ đồ hơi nước tụ thành giọt ở bên ngoài thành cốc.",
		2980,
	],
	[
		"Vậy là cốc chẳng thủng! Nước bên ngoài cốc đến từ không khí.",
		"Tép chỉ vào cốc đá có nước đọng ở mặt ngoài.",
		2990,
	],
	[
		"Tép cất khăn, lấy đế lót cốc. Lần này thì bàn khô rồi!",
		"Tép đặt đế lót dưới cốc nước đá.",
		3440,
	],
] as const;

export function dewExample(plan: Sequence): Sequence {
	const hero = plan.series?.characters?.[0];
	if (!usesTep(plan) || !hero || plan.shots.length)
		throw Error("Chỉ dùng mẫu này khi chưa chia cảnh.");
	const shots = dew.map(([narration, visual, durationMs], i) => ({
		id: crypto.randomUUID(),
		narration,
		visual,
		durationMs,
		scene: titles[i],
		chapter: "Cốc nước đá",
		motion: "",
		characters: i === 6 || i === 7 ? [] : [hero.id],
	}));
	return {
		pace: plan.pace,
		series: plan.series,
		source: shots.map((s) => s.narration).join(" "),
		shots,
	};
}

const dewActions = [
	"Start on the wet glass. Tép leans in, tilts the head and blinks once as a bead catches the light. Ease closer, keeping the glass upright.",
	"Track one bead down the outside of the glass. It catches a smaller bead and rolls faster. Keep the rim and ice steady.",
	"Tép gestures from the sealed yellow lid on the left to the blue lid on the right. Hold both dry jars in the same wide frame.",
	"Tép cools only the blue-lidded jar on the right. Follow the hand, then rack focus to the glass. Keep the yellow jar dry and still.",
	"Tiny beads emerge on the outside of the blue-lidded jar. Tép widens the eyes and looks back at the dry yellow jar.",
	"Tép lifts the magnifier toward the lens. Ease through the lens into a close view of drifting specks, preserving the direction of light.",
	"Macro diagram. Specks drift toward the cold wall, slowing near the surface. Hold the boundary fixed. No characters or labels.",
	"Macro diagram. Several specks collect on the exterior surface and merge into one round droplet. Keep the glass intact. No characters or labels.",
	"Pull back from the bead. Tép points to the outside of the glass and nods once. Keep the water level constant.",
	"Tép raises the glass slightly, slides the coaster underneath and sets the glass down. End on the dry tabletop and a satisfied smile.",
];
export function dewMovement(
	shot: Pick<Sequence["shots"][number], "narration" | "visual">,
) {
	const id = dew.findIndex(
		([line, visual]) => line === shot.narration && visual === shot.visual,
	);
	return dewActions[id];
}
