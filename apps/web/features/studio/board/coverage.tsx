import type { BoardShot, Storyboard } from "@ns/contracts";
import styles from "./board.module.css";

export const points = (raw = "") => [
	...new Set(
		raw
			.split("\n")
			.map((x) => x.trim())
			.filter(Boolean),
	),
];

export function coverageRows(board: Storyboard) {
	const items = points(board.mustCover);
	const evidence = board.coverage ?? [];
	const rows = (items.length ? items : evidence.map((x) => x.point)).map(
		(point) => {
			const match = evidence.find((x) => x.point === point);
			const index = board.shots.findIndex(
				(s) =>
					s.id === match?.id &&
					match.quote.trim().length >= 3 &&
					s.narration.includes(match.quote),
			);
			return { point, index, match };
		},
	);
	return rows;
}
export function Coverage({
	board,
	update,
}: {
	board: Storyboard;
	update: (patch: Partial<Storyboard>) => void;
}) {
	const items = points(board.mustCover);
	const rows = coverageRows(board);
	if (!rows.length) return null;
	if (items.length > 12 || items.some((x) => x.length > 180))
		return <small role="alert">Tối đa 12 ý, mỗi dòng 180 ký tự.</small>;
	const missing = rows.filter((x) => x.index < 0).length;
	function assign(point: string, shot?: BoardShot) {
		const other = rows
			.filter((x) => x.point !== point)
			.map((x) => x.match ?? { point: x.point, quote: "" });
		update({
			coverage: [
				...other,
				{ point, id: shot?.id, quote: shot?.narration ?? "" },
			],
		});
	}
	return (
		<details className={styles.coverage} open={missing > 0}>
			<summary>
				{items.length ? "Ý cần có" : "Dàn ý AI đề xuất"} ·{" "}
				{rows.length - missing}/{rows.length} có lời đối chiếu
				{missing > 0 ? " · " + missing + " cần bổ sung" : ""}
			</summary>
			<small>
				Đọc câu trích để kiểm tra ý. Khi viết lại, AI sẽ ưu tiên các ý còn
				thiếu. Chọn lại cảnh nếu bạn đã sửa lời.
			</small>
			{rows.map(({ point, index, match }) => (
				<div className={styles.point} key={point}>
					<div>
						<strong>{point}</strong>
						<small>{index < 0 ? "Chưa có câu khớp" : match?.quote}</small>
					</div>
					<select
						aria-label={"Cảnh cho " + point}
						value={index}
						onChange={(e) => assign(point, board.shots[Number(e.target.value)])}
					>
						<option value={-1}>Chưa gắn</option>
						{board.shots.map((s, i) => (
							<option key={s.id} value={i} disabled={!s.narration.trim()}>
								Cảnh {i + 1}
							</option>
						))}
					</select>
				</div>
			))}
		</details>
	);
}
