import type { Storyboard } from "@ns/contracts";
import { useState } from "react";
import { coverageRows } from "./coverage";
import d from "./director.module.css";
import { selectedPack } from "./video-skills";
export type Brief = { article?: string; direction: string };
type Props = {
	setTopic: (value: string) => void;
	providerPath: string;
	board: Storyboard;
	source: string;
	sameTopic: boolean;
	canWrite: boolean;
	dirty: boolean;
	locked: boolean;
	note: string;
	advanced: () => void;
	draft: (brief: Brief) => void;
	accept: () => void;
	save: () => void;
	undo?: () => void;
};
export function Director({
	setTopic,
	providerPath,
	board,
	source,
	sameTopic,
	canWrite,
	locked,
	note,
	advanced,
	draft,
	accept,
	save,
	undo,
	dirty,
}: Props) {
	const [include, toggle] = useState(Boolean(source) && sameTopic);
	const [selected, select] = useState(0);
	const [checked, check] = useState<Storyboard>();
	const scenes = board.shots;
	const has = scenes.some((s) => s.narration.trim());
	const current = Math.min(selected, scenes.length - 1);
	const shot = scenes[current];
	const rows = coverageRows(board);
	const missing = rows.filter((r) => r.index < 0);
	const verified = scenes.every(
		(s) => s.approved || !s.verify || s.evidence.trim(),
	);
	const complete =
		scenes.length === 6 &&
		scenes.every(
			(s) =>
				s.seconds === 10 &&
				s.purpose.trim() &&
				s.narration.trim() &&
				s.visual.trim() &&
				(!s.locked || s.approved),
		);
	const flexible =
		scenes.some((s) => !s.locked && !s.approved) && scenes.length <= 6;
	const approved = scenes.every((s) => s.approved);
	function propose(change: string) {
		draft({
			article: include ? source : undefined,
			direction:
				(selectedPack(board.skills)?.direction ??
					"Theo chỉ dẫn tùy chỉnh của video.") +
				" " +
				change +
				" Bám sát dữ kiện được cung cấp. Đảm bảo mỗi ý chính có câu thoại minh chứng và hành động nhìn thấy được. Không suy diễn chi tiết thiếu nguồn.",
		});
	}
	return (
		<div className={d.layout}>
			<div className={d.main}>
				<div className={d.top}>
					<span className={d.brand}>
						<svg
							aria-hidden="true"
							width="21"
							height="21"
							viewBox="0 0 24 24"
							fill="currentColor"
						>
							<path d="M10 3Q11 12 20 13Q11 14 10 23Q9 14 0 13Q9 12 10 3M19 0Q20 5 24 5Q20 6 19 10Q18 6 14 5Q18 5 19 0" />
						</svg>
						Đạo diễn AI
					</span>
					<button
						type="button"
						className={d.link}
						disabled={locked}
						onClick={advanced}
					>
						Chỉnh chi tiết
					</button>
				</div>
				{has ? (
					<h2>{board.topic || "Kịch bản của bạn"}</h2>
				) : (
					<>
						<div>
							<h2>Bạn muốn kể câu chuyện gì?</h2>
							<p className={d.intro}>
								AI sẽ viết lời đọc, hình ảnh và chuyển động cho 6 cảnh.
							</p>
						</div>
						<label className={d.idea}>
							<span>Ý tưởng video</span>
							<textarea
								rows={2}
								maxLength={500}
								value={board.topic}
								disabled={locked}
								placeholder="Ví dụ, vì sao nhiều người cùng nhớ sai một sự kiện?"
								onChange={(e) => {
									toggle(false);
									setTopic(e.target.value);
								}}
							/>
						</label>
					</>
				)}
				{source && (
					<details className={d.source}>
						<summary>
							{include ? "Dùng bài gốc" : "Không gửi bài gốc"} ·{" "}
							{source.length.toLocaleString("vi")} ký tự
						</summary>
						<p>{source}</p>
						<label>
							<input
								type="checkbox"
								checked={include}
								disabled={locked}
								onChange={(e) => toggle(e.target.checked)}
							/>{" "}
							Gửi kèm nội dung bài khi tạo kịch bản
						</label>
					</details>
				)}
				{has && (
					<>
						<div className={d.top}>
							<strong>
								{scenes.length} cảnh ·{" "}
								{scenes.reduce((a, s) => a + s.seconds, 0)} giây
							</strong>
							<span>{dirty ? "Chưa lưu" : "Đã lưu"}</span>
						</div>
						<div className={d.list}>
							{scenes.map((s, i) => (
								<button
									key={s.id}
									type="button"
									aria-pressed={current === i}
									onClick={() => select(i)}
								>
									<b>{String(i + 1).padStart(2, "0")}</b>
									<span>
										{s.narration || "Thiếu lời đọc"}
										{s.check && (
											<small className={d.check}>Cần xem lại · {s.check}</small>
										)}
										{current === i && (
											<span className={d.mobile}>
												{s.visual}
												<br />
												{s.motion}
											</span>
										)}
										{s.approved ? " ✓" : s.locked ? " · Đã khóa" : ""}
									</span>
								</button>
							))}
						</div>
						{rows.length > 0 && (
							<details open={missing.length > 0}>
								<summary>
									{rows.length - missing.length}/{rows.length} ý có trong lời
									đọc
								</summary>
								{rows.map((r) => (
									<div key={r.point}>
										{r.index < 0 ? "Thiếu" : "Cảnh " + (r.index + 1)} ·{" "}
										{r.point}
									</div>
								))}
							</details>
						)}
						{!complete && (
							<p>
								Vào Chỉnh chi tiết để hoàn tất 6 cảnh, mỗi cảnh 10 giây với lời
								đọc, mục đích và hình ảnh. Mở khóa cảnh chưa duyệt trước khi
								duyệt chung.
							</p>
						)}
						{complete && !missing.length && (
							<>
								{!verified && source && (
									<label>
										<input
											type="checkbox"
											disabled={locked}
											checked={checked === board}
											onChange={(e) =>
												check(e.target.checked ? board : undefined)
											}
										/>{" "}
										Tôi đã đối chiếu tất cả dữ kiện với bài gốc và xác nhận bài
										này là nguồn cho các cảnh còn thiếu nguồn.
									</label>
								)}
								<button
									type="button"
									className={d.primary}
									disabled={locked || (!verified && checked !== board)}
									data-flow-approve="true"
									onClick={accept}
								>
									{approved ? "Dùng 6 cảnh đã duyệt" : "Duyệt và dùng 6 cảnh"} →
								</button>
								{!verified && source && (
									<small>
										Nếu dùng nguồn khác, thêm nguồn từng cảnh trong Chỉnh chi
										tiết.
									</small>
								)}
							</>
						)}
						<div className={d.actions}>
							{dirty && (
								<button type="button" disabled={locked} onClick={save}>
									Lưu nháp
								</button>
							)}
							{undo && (
								<button type="button" disabled={locked} onClick={undo}>
									Hoàn tác bản AI
								</button>
							)}
						</div>
					</>
				)}
				{flexible &&
					(canWrite ? (
						<>
							<div className={d.actions}>
								{has ? (
									<>
										{missing.length > 0 && (
											<button
												type="button"
												className={d.primary}
												disabled={locked}
												onClick={() =>
													propose("Bổ sung trọn vẹn các ý thiếu, giữ ý đã có.")
												}
											>
												Bổ sung ý thiếu
											</button>
										)}
										<button
											type="button"
											disabled={locked}
											onClick={() =>
												propose(
													"Viết lại với mở đầu gây tò mò hơn, trả lời ở phần kết.",
												)
											}
										>
											Mở đầu cuốn hơn
										</button>
										<button
											type="button"
											disabled={locked}
											onClick={() =>
												propose(
													"Giải thích sâu hơn bằng ví dụ cụ thể. Giữ các ý đã đúng.",
												)
											}
										>
											Giải thích sâu hơn
										</button>
									</>
								) : null}
							</div>
							{!has && (
								<button
									type="button"
									className={d.primary}
									disabled={locked || !board.topic.trim()}
									onClick={() => propose("Tạo kịch bản 60 giây.")}
								>
									Tạo kịch bản với AI →
								</button>
							)}
							<small>
								AI tự chọn theo tác vụ. Bạn sẽ xem dữ liệu trước khi gửi.
							</small>
						</>
					) : (
						<div className={d.setup}>
							<p>
								Chưa có AI viết kịch bản. Bạn có thể kết nối AI hoặc tự viết
								trong mục Chỉnh chi tiết.
							</p>
							<a href={providerPath} target="_blank" rel="noreferrer">
								Mở nhà cung cấp AI ↗
							</a>
						</div>
					))}
				{note && (
					<div role="status" className={d.notice}>
						{note}
					</div>
				)}
			</div>
			<aside className={d.side}>
				<div className={d.cover}>
					<div className={d.time}>
						<span>9:16</span>
						<span>{has ? "MINH HỌA · CẢNH " + (current + 1) : "01:00"}</span>
					</div>
					<div className={d.art} aria-hidden="true" />
					<div className={d.caption}>
						<span>{has ? shot.purpose : "BỐ CỤC MINH HỌA"}</span>
						<strong>
							{has ? shot.narration : board.topic || "Ý tưởng của bạn"}
						</strong>
					</div>
					<div className={d.track}>
						{(has
							? scenes.map((s) => s.id)
							: ["a", "b", "c", "d", "e", "f"]
						).map((id, i) => (
							<i key={id} data-active={i === current} />
						))}
					</div>
				</div>
				{has && (
					<div className={d.direction}>
						<strong>Hình ảnh cảnh {current + 1}</strong>
						<p>{shot.visual}</p>
						<small>{shot.motion}</small>
					</div>
				)}
			</aside>
		</div>
	);
}
