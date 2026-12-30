import type { PlannerView } from "@ns/contracts";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Controls } from "./console";

type Slot = PlannerView["slots"][number];
const states = {
	due: "Đến hạn",
	held: "Tạm dừng dựng",
	waiting: "Sắp tới",
	blocked: "Cần xử lý",
	done: "Đã xác nhận",
};
function status(slot: Slot, paused: boolean, now: number): keyof typeof states {
	if (slot.confirmedAt) return "done";
	if (
		slot.preparation === "FAILED" ||
		slot.issue ||
		paused ||
		slot.status === "NEEDS_REVIEW"
	)
		return "blocked";
	if (slot.campaignPaused && slot.preparation !== "READY") return "held";
	return Date.parse(slot.at) <= now ? "due" : "waiting";
}
function localTime(value: string) {
	return new Date(value).toLocaleString("vi-VN", {
		timeZone: "Asia/Ho_Chi_Minh",
		dateStyle: "short",
		timeStyle: "short",
	});
}
function Actions({ slot, send }: { slot: Slot; send: Controls["send"] }) {
	const [mode, setMode] = useState<"move" | "confirm" | "report" | null>(null);
	const { slotId, version, at } = slot;
	if (!mode)
		return (
			<div className="tools">
				<button
					className="secondary"
					type="button"
					onClick={() => setMode("move")}
				>
					Đổi giờ
				</button>
				<button
					className="secondary"
					type="button"
					onClick={() => setMode("report")}
				>
					Ghi lỗi
				</button>
				<button type="button" onClick={() => setMode("confirm")}>
					Đã đăng thủ công
				</button>
			</div>
		);
	return (
		<form
			onSubmit={async (e) => {
				e.preventDefault();
				const data = new FormData(e.currentTarget);
				const ref = { slotId, at, version };
				const ok = await send(
					mode === "move"
						? {
								...ref,
								action: mode,
								nextAt: new Date(`${data.get("time")}:00+07:00`).toISOString(),
							}
						: mode === "report"
							? { ...ref, action: mode, issue: String(data.get("issue")) }
							: { ...ref, action: mode },
				);
				if (ok) setMode(null);
			}}
		>
			{mode === "move" && (
				<label>
					Giờ mới · GMT+7
					<input
						required
						name="time"
						type="datetime-local"
						defaultValue={new Date(Date.parse(at) + 25200000)
							.toISOString()
							.slice(0, 16)}
					/>
				</label>
			)}
			{mode === "report" && (
				<label>
					Lỗi khi đăng
					<input
						name="issue"
						maxLength={300}
						required
						defaultValue={slot.issue ?? ""}
					/>
				</label>
			)}
			{mode === "confirm" && (
				<p>
					Xác nhận bạn đã tự đăng bài này lên kênh bên trên. Lịch sẽ được khóa
					và ghi nhận người xác nhận.
				</p>
			)}
			<div className="tools">
				<button type="submit">
					{mode === "move"
						? "Lưu giờ mới"
						: mode === "report"
							? "Lưu lỗi"
							: "Xác nhận đã đăng"}
				</button>
				<button
					type="button"
					className="secondary"
					onClick={() => setMode(null)}
				>
					Hủy
				</button>
			</div>
		</form>
	);
}
const preparation = {
	MANUAL: "Chưa bật chuẩn bị tệp",
	PENDING: "Chờ chuẩn bị tệp",
	RENDERING: "Đang dựng video",
	FAILED: "Lỗi chuẩn bị tệp",
	READY: "Tệp sẵn sàng",
};
export function Delivery({
	view,
	base,
	send,
	apiBase,
}: Controls & { base: string; apiBase: string }) {
	const files = `${apiBase}/api/v1/${base}/video-exports/scheduled`;
	const [now, setNow] = useState(Date.now);
	const [filter, setFilter] = useState("all"),
		[channel, setChannel] = useState("");
	useEffect(() => {
		const timer = setInterval(() => setNow(Date.now()), 15000);
		return () => clearInterval(timer);
	}, []);
	const channels = new Map(view.channels.map((c) => [c.id, c]));
	const rows = view.slots
		.filter((s) => !channel || s.channelId === channel)
		.map((slot) => {
			const target = channels.get(slot.channelId);
			const paused = target?.status === "PAUSED";
			return { slot, target, paused, state: status(slot, paused, now) };
		});
	const visible = rows.filter((r) => filter === "all" || r.state === filter);
	const manage = ["OWNER", "ADMIN", "MANAGER"].includes(view.role);
	return (
		<section className="panel">
			<div className="row">
				<h2>Hàng đợi đăng thủ công</h2>
				<select
					aria-label="Lọc theo kênh"
					value={channel}
					onChange={(e) => setChannel(e.target.value)}
				>
					<option value="">Tất cả kênh</option>
					{view.channels.map((c) => (
						<option value={c.id} key={c.id}>
							{c.name}
						</option>
					))}
				</select>
			</div>
			<div className="catalog-nav">
				{Object.entries({ all: "Tất cả", ...states }).map(([key, label]) => (
					<button
						key={key}
						type="button"
						className="secondary"
						aria-pressed={key === filter}
						onClick={() => setFilter(key)}
					>
						{label} (
						{key === "all"
							? rows.length
							: rows.filter((r) => r.state === key).length}
						)
					</button>
				))}
			</div>
			{!visible.length && <p>Không có lịch trong mục này.</p>}
			{visible.map(({ slot, target, paused, state }) => (
				<details key={slot.slotId} className="delivery">
					<summary>
						<b>
							{slot.title} · v{slot.version}
						</b>{" "}
						· {target?.name} · {localTime(slot.at)} · {states[state]}{" "}
						{!paused &&
							slot.status === "SCHEDULED" &&
							`· ${preparation[slot.preparation]}`}
					</summary>
					<p style={{ whiteSpace: "pre-wrap" }}>{slot.text}</p>
					{slot.confirmedAt ? (
						<p data-state="ready">
							Đã xác nhận thủ công lúc {localTime(slot.confirmedAt)}
						</p>
					) : (
						<>
							{!paused && slot.status === "SCHEDULED" && (
								<>
									{slot.preparation === "FAILED" && (
										<p data-state="offline">
											{slot.preparationError === "CHECK_ACCESS"
												? "Kiểm tra quyền người đặt lịch và bản duyệt."
												: slot.preparationError === "SCENE_LIMIT"
													? "Nội dung quá dài. Hãy rút gọn và duyệt lại."
													: "Không dựng được video. Hãy thử lại."}
										</p>
									)}
									{manage &&
										!slot.campaignPaused &&
										["FAILED", "MANUAL"].includes(slot.preparation) && (
											<button
												type="button"
												onClick={() =>
													send({
														action: "prepare",
														slotId: slot.slotId,
														version: slot.version,
														at: slot.at,
													})
												}
											>
												{slot.preparation === "FAILED"
													? "Thử lại"
													: "Bật chuẩn bị tệp"}
											</button>
										)}
									{(manage || view.role === "CREATOR") &&
										slot.preparation === "READY" && (
											<div className="tools">
												<a href={`${files}/${slot.slotId}/video`}>Tải MP4</a>
												<a href={`${files}/${slot.slotId}/caption`}>
													Tải caption
												</a>
											</div>
										)}
								</>
							)}
							{slot.campaignPaused && (
								<p>
									Chiến dịch tạm dừng dựng tự động. Bạn vẫn có thể thao tác thủ
									công.
								</p>
							)}
							{slot.issue && <p data-state="offline">{slot.issue}</p>}
							{paused && <p>Kênh tạm dừng.</p>}
							<Link href={`/${base}/planner?item=${slot.itemId}`}>
								{slot.status === "NEEDS_REVIEW"
									? "Cần duyệt và đặt lịch lại"
									: "Mở nội dung và xuất video"}
							</Link>
							{manage && !paused && slot.status === "SCHEDULED" && (
								<Actions key={slot.at + slot.version} slot={slot} send={send} />
							)}
						</>
					)}
				</details>
			))}
		</section>
	);
}
