export function editorialFixture(body) {
	const shots = body.shots ?? [
		...body.observe,
		...body.explain,
		...body.apply,
		...body.answer,
	];
	return {
		...body,
		editorial: {
			question: "Chi tiết mở đầu được giải thích thế nào?",
			hooks: [
				{ angle: "VISUAL", opening: shots[0].narration },
				{ angle: "PREDICT", opening: "Bạn đoán điều gì sẽ xảy ra tiếp theo?" },
				{ angle: "CHOICE", opening: "Bạn chọn kiểm tra điều nào đầu tiên?" },
			],
			selected: 1,
			payoff: shots.length,
			limits: "Chỉ xét tình huống được mô tả.",
		},
	};
}

export const reviewedScenes = (p) =>
	p.sceneRanges.map(({ first, last }) => ({
		first,
		bridge: p.lines[first - 1],
		takeaway: p.lines[last - 1],
		example: "",
		line: 0,
		fix: "",
	}));
