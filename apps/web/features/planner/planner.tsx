"use client";
import { type PlannerCommand, PlannerView } from "@ns/contracts";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { errorStatus, request } from "../../lib/api";
import { message } from "../catalog/catalog-model";
import { VideoExport } from "./video-export";

export function Planner({
	apiBase,
	workspaceId,
}: {
	apiBase: string;
	workspaceId: string;
}) {
	const path = `workspaces/${encodeURIComponent(workspaceId)}/planner`;
	const [view, setView] = useState<PlannerView>();
	const initial = useSearchParams().get("item") ?? "";
	const [selected, setSelected] = useState(initial);
	useEffect(() => setSelected(initial), [initial]);
	const [error, setError] = useState("");
	const [busy, setBusy] = useState(false);
	const [notice, setNotice] = useState("");

	useEffect(() => {
		const abort = new AbortController();
		request(apiBase, path, { signal: abort.signal })
			.then((body) => {
				if (!abort.signal.aborted) setView(PlannerView.parse(body));
			})
			.catch((e) => {
				if (!abort.signal.aborted) setError(message(e));
			});
		return () => abort.abort();
	}, [apiBase, path]);
	async function submit(cmd: PlannerCommand) {
		setBusy(true);
		setError("");
		setNotice("");
		try {
			await request(apiBase, path, {
				method: "POST",
				headers: { "Content-Type": "application/json", "X-NextSocial": "1" },
				body: JSON.stringify(cmd),
			});
			setSelected(cmd.itemId);
			setNotice(
				{
					create: "Đã tạo nội dung.",
					trashProject: "Đã chuyển dự án vào thùng rác.",
					restoreProject: "Đã khôi phục dự án.",
					edit: "Đã lưu bản mới.",
					story: "Đã lưu bản dựng.",
					approve: "Đã duyệt phiên bản.",
					schedule: "Đã lưu lịch.",
				}[cmd.action],
			);
			setView(PlannerView.parse(await request(apiBase, path)));
		} catch (e) {
			setError(
				errorStatus(e) === 409
					? "Có xung đột. Kiểm tra phiên bản, trạng thái kênh và lịch đã đặt."
					: message(e),
			);
			if (errorStatus(e) === 409) {
				try {
					setView(PlannerView.parse(await request(apiBase, path)));
				} catch (reloadError) {
					setError(message(reloadError));
				}
			} else if ([401, 403].includes(errorStatus(e))) setView(undefined);
		} finally {
			setBusy(false);
		}
	}
	const current = view?.items.find((i) => i.itemId === selected);
	const write =
		view && ["OWNER", "ADMIN", "MANAGER", "CREATOR"].includes(view.role);
	const approve =
		view && ["OWNER", "ADMIN", "MANAGER", "REVIEWER"].includes(view.role);
	const schedule = view && ["OWNER", "ADMIN", "MANAGER"].includes(view.role);
	return (
		<>
			{error && <p role="alert">{error}</p>}
			{notice && <p role="status">{notice}</p>}
			{!view && !error && <p>Đang tải…</p>}
			{view && (
				<>
					<section className="panel">
						<h2>Biên tập</h2>
						<label>
							Chọn nội dung
							<select
								disabled={busy}
								value={selected}
								onChange={(e) => {
									setSelected(e.target.value);
									setError("");
									setNotice("");
								}}
							>
								<option value="">
									Chọn nội dung{write ? " hoặc tạo mới" : ""}
								</option>
								{view.items.map((i) => (
									<option key={i.itemId} value={i.itemId}>
										{i.title} · v{i.version}
									</option>
								))}
							</select>
						</label>
						{write &&
							(view.channels.length ? (
								<form
									key={`${current?.itemId}:${current?.version}`}
									onSubmit={(e) => {
										e.preventDefault();
										const data = new FormData(e.currentTarget);
										const fields = {
											title: String(data.get("title")),
											text: String(data.get("text")),
										};
										void submit(
											current
												? {
														action: "edit",
														itemId: current.itemId,
														version: current.version,
														...fields,
													}
												: {
														action: "create",
														channelId: String(data.get("channel")),
														itemId: crypto.randomUUID(),
														...fields,
													},
										);
									}}
								>
									{!current && (
										<label>
											Kênh phụ trách
											<select name="channel" required>
												{view.channels.map((c) => (
													<option key={c.id} value={c.id}>
														{c.name}
													</option>
												))}
											</select>
										</label>
									)}
									<label>
										Tiêu đề
										<input
											name="title"
											required
											maxLength={160}
											defaultValue={current?.title}
										/>
									</label>
									<label>
										Nội dung
										<small>
											{current?.film
												? "Nội dung dùng cho caption. Sửa hình, giọng và phụ đề trong Video Studio."
												: "Mỗi đoạn xuống dòng bắt đầu một cảnh video."}
										</small>
										<textarea
											aria-label="Nội dung"
											name="text"
											required
											maxLength={12000}
											defaultValue={current?.text}
										/>
									</label>
									<button type="submit" disabled={busy}>
										{current ? "Lưu bản sửa" : "Tạo nội dung"}
									</button>
								</form>
							) : (
								<p>
									Cần có kênh phụ trách.{" "}
									<Link href={`/workspaces/${workspaceId}/catalog`}>
										Mở quản lý kênh
									</Link>
								</p>
							))}
						{current && (
							<>
								<p>
									Phiên bản {current.version} ·{" "}
									{current.approved ? "Đã duyệt" : "Chờ duyệt"}
								</p>
								{!write && <p>{current.text}</p>}
								<p>
									{current.studioDeletedAt ? (
										"Dự án đang ở thùng rác Studio."
									) : (
										<Link
											href={`/workspaces/${workspaceId}/studio?item=${current.itemId}`}
										>
											{current.film
												? "Xem bản dựng 60 giây"
												: "Tạo video 60 giây trong Studio"}{" "}
											→
										</Link>
									)}
								</p>
								{approve && !current.approved && (
									<button
										type="button"
										disabled={busy}
										onClick={() =>
											submit({
												action: "approve",
												itemId: current.itemId,
												version: current.version,
											})
										}
									>
										Duyệt phiên bản
									</button>
								)}
								{schedule && current.approved && (
									<form
										key={current.itemId + current.version}
										onSubmit={(e) => {
											e.preventDefault();
											const data = new FormData(e.currentTarget);
											const ids = data.getAll("channels").map(String);
											if (!ids.length) {
												setError("Chọn ít nhất một kênh đích.");
												return;
											}
											void submit({
												action: "schedule",
												itemId: current.itemId,
												version: current.version,
												at: new Date(String(data.get("at"))).toISOString(),
												channelIds: ids,
											});
										}}
									>
										<fieldset>
											<legend>Kênh đích</legend>
											{view.channels.map((c) => (
												<label key={c.id}>
													<input
														type="checkbox"
														name="channels"
														value={c.id}
														disabled={c.status !== "ACTIVE"}
													/>
													{c.name}
													{c.status === "PAUSED" ? " · Tạm dừng" : ""}
												</label>
											))}
										</fieldset>
										<label>
											Thời gian theo múi giờ máy
											<input name="at" type="datetime-local" required />
										</label>
										<button type="submit" disabled={busy}>
											Lên lịch
										</button>
									</form>
								)}
							</>
						)}
					</section>
					<section className="panel">
						<h2>Lịch đa kênh</h2>
						{!view.slots.length && <p>Chưa có lịch.</p>}
						<ul>
							{view.slots.map((s) => (
								<li key={s.channelId + s.at}>
									<strong>
										{s.title} · v{s.version}
									</strong>
									<p>
										{view.channels.find((c) => c.id === s.channelId)?.name} ·{" "}
										{new Date(s.at).toLocaleString("vi-VN")} ·{" "}
										{s.confirmedAt
											? "Đã xác nhận thủ công"
											: s.issue || s.preparationError
												? "Cần xử lý"
												: s.status === "SCHEDULED"
													? s.campaignPaused
														? "Tạm dừng dựng tự động"
														: s.preparation === "READY"
															? "Tệp sẵn sàng"
															: "Chờ xử lý"
													: "Cần duyệt và đặt lịch lại"}
									</p>
									<details>
										<summary>Xem nội dung đã lên lịch</summary>
										{s.text}
									</details>
									{write && s.status === "SCHEDULED" && (
										<VideoExport
											key={s.version}
											workspaceId={workspaceId}
											apiBase={apiBase}
											slot={s}
										/>
									)}
								</li>
							))}
						</ul>
					</section>
				</>
			)}
		</>
	);
}
