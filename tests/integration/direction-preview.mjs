import { pathToFileURL } from "node:url";
import { words } from "@ns/contracts";
import { sample } from "./script-preview.mjs";
import { reviewScript } from "../../apps/api/dist/modules/ai/script-review.js";

export async function example() {
	const { research, selected, team } = sample();
	const story = await reviewScript(research, selected, team);
	if (story.next !== "DIRECT") throw Error(story.next);
	const person = {
		id: "e2674ab2-3051-4ac9-acd3-2a5399c35999",
		name: "Lan",
		appearance: "Short black hair, round glasses",
		wardrobe: "Yellow coat, canvas backpack",
	};
	const series = {
		name: "Bến xe",
		cast: "Red bus A, blue bus B",
		characters: [person],
		setting: "Miniature bus route",
		look: "Vertical 9:16, tabletop models, morning light",
	};
	const data = [
		[
			"Trạm đón",
			"Dừng xe",
			"East stop",
			[
				[
					0,
					"Đặt nghịch lý",
					story.openingFrame,
					"The second hand advances while the red bus stays still.",
					"Cửa xe A mở",
					"Xe A đứng yên, kim chạy",
					"Tìm nguyên nhân đồng hồ vẫn chạy",
				],
			],
		],
		[
			"Trạm đón",
			"Dừng xe",
			"East stop",
			[
				[
					0,
					"Thấy hành khách lên xe",
					"A tiny passenger in a yellow coat at the open door of the stationary red bus.",
					"Lan steps onto the bus, doors close behind her.",
					"Xe A đứng yên, kim chạy",
					"Lan đã lên xe A",
					"Chuyển từ chờ đợi sang giờ đến",
					true,
				],
			],
		],
		[
			"Bến cuối",
			"Đến bến",
			"West terminal",
			[
				[
					13,
					"Xe B đến trước",
					"Blue model bus alone at the west terminal, empty adjacent bay.",
					"Blue bus slows into the bay.",
					"Xe B vào bến",
					"Xe B đã dừng",
					"Đợi xe A xuất hiện",
				],
				[
					0,
					"So sánh hai xe",
					"Parked blue bus and red bus approaching the empty bay from the right.",
					"Red bus parks alongside the blue bus.",
					"Xe B đã dừng",
					"Hai xe đã dừng",
					"Đổi sang so sánh thời gian",
				],
			],
		],
		[
			"Bến cuối",
			"Đến bến",
			"West terminal",
			[
				[
					0,
					"So tổng thời gian",
					"Overhead miniature terminal with two parked buses and matched timer dials.",
					"Camera tilts from both buses to the dials.",
					"Hai xe đã dừng",
					"Hai đồng hồ cạnh xe",
					"Tách khoảng chờ khỏi khoảng chạy",
				],
			],
		],
		[
			"Giả định",
			"Thử thay đổi",
			"East stop",
			[
				[
					11,
					"Minh họa thời gian chờ",
					"Toy red bus beside a long queue, Lan last in line.",
					"The queue advances toward the open door.",
					"Hàng dài chờ xe",
					"Lan đứng cạnh cửa",
					"Theo dõi thời gian chờ",
					true,
				],
				[
					0,
					"Thời gian vẫn trôi",
					"Side view of Lan by the red bus door, large ticking clock in foreground.",
					"Clock hand moves as Lan boards.",
					"Lan đứng cạnh cửa",
					"Lan đã lên xe A",
					"Trở lại kết quả",
					true,
				],
			],
		],
		[
			"Giả định",
			"Kết luận",
			"West terminal",
			[
				[
					9,
					"Nhắc lại kết quả",
					"Wide model terminal showing blue bus parked before red bus reaches its bay.",
					"The red bus rolls to a stop.",
					"Xe A vào bến",
					"Hai xe đã dừng",
					"Chỉ ra giới hạn",
				],
				[
					0,
					"Khép câu hỏi",
					"Stopped red and blue buses, two miniature clocks and a partly hidden road beyond.",
					"Pull back to reveal the road disappearing behind a hill.",
					"Hai xe đã dừng",
					"Đường đi bị khuất",
					"Kết thúc",
				],
			],
		],
	];
	const lines = data.map(([chapter, scene, location, rows], i) => ({
		chapter,
		scene,
		location,
		frames: rows.map(
			([through, purpose, visual, motion, start, end, cut, lan]) => ({
				through: through || words(story.copy[i].narration).length,
				purpose,
				visual,
				motion,
				start,
				end,
				cut,
				kind: "HYPOTHESIS",
				characters: lan ? [person.id] : [],
			}),
		),
	}));
	const plan = { series, lines };
	return {
		research,
		story,
		plan,
		prepare: (durations) =>
			story.storyboard(research, "director", plan, durations),
	};
}
export function ballot(deck) {
	return {
		digest: deck.digest,
		findings: deck.frames.map((f) => ({
			frame: f.ordinal,
			meaning: f.purpose,
			matchesNarration: true,
			consistent: true,
			plausibleMotion: true,
			honestDepiction: true,
			addsInformation: true,
		})),
	};
}
if (
	process.argv[1] &&
	import.meta.url === pathToFileURL(process.argv[1]).href
) {
	const { prepare, research } = await example();
	const deck = prepare();
	if (!deck.reviewVisual) throw Error(JSON.stringify(deck));
	console.log("Phân cảnh mẫu · thời lượng ước tính · phiếu mô phỏng");
	for (const f of deck.frames)
		console.log(f.ordinal, f.startMs, f.endMs, f.scene, f.purpose, f.narration);
	console.log(deck.reviewVisual(research, "visual-reader", ballot(deck)).next);
}
