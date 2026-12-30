import { PlannerCommand, type PlannerView } from "@ns/contracts";
import Link from "next/link";
import { useRef, useState } from "react";
import { request } from "../../lib/api";
import { message } from "../catalog/catalog-model";
import css from "./studio-home.module.css";

export function StudioHome({
	refresh,
	view,
	base,
	apiBase,
}: {
	view: PlannerView;
	refresh: (notice?: string) => Promise<void>;
	base: string;
	apiBase: string;
}) {
	const [idea, set] = useState("");
	const [script, mode] = useState(false);
	const [query, filter] = useState("");
	const [error, fail] = useState("");
	const [busy, lock] = useState(false);
	const picker = useRef<HTMLInputElement>(null);
	const attempt = useRef<{ signature: string; id: string } | null>(null);
	const channels = view.channels.filter((c) => c.status === "ACTIVE");
	const channelNames = new Map(view.channels.map((c) => [c.id, c.name]));
	const [limit, more] = useState(6);
	const [trash, showTrash] = useState(false);
	const deleted = view.items.filter((i) => i.studioDeletedAt);
	const inTrash = trash && deleted.length > 0;
	async function moveProject(item: PlannerView["items"][number]) {
		const restore = !!item.studioDeletedAt;
		if (
			busy ||
			(!restore &&
				!confirm(
					"Chuyển dự án “" +
						item.title +
						"” vào thùng rác của Studio cho cả workspace? Nội dung và lịch đăng vẫn được giữ. Bạn có thể khôi phục dự án.",
				))
		)
			return;
		lock(true);
		fail("");
		try {
			const cmd = PlannerCommand.parse({
				action: restore ? "restoreProject" : "trashProject",
				itemId: item.itemId,
				version: item.version,
				studioRevision: item.studioRevision ?? 0,
			});
			await request(apiBase, base + "/planner", {
				method: "POST",
				headers: { "Content-Type": "application/json", "X-NextSocial": "1" },
				body: JSON.stringify(cmd),
			});
			await refresh(
				restore ? "Đã khôi phục dự án." : "Đã chuyển dự án vào thùng rác.",
			);
			if (restore && deleted.length === 1) showTrash(false);
		} catch (e) {
			fail(message(e));
		} finally {
			lock(false);
		}
	}
	const items = view.items.filter(
		(i) =>
			Boolean(i.studioDeletedAt) === inTrash &&
			(i.title + " " + (channelNames.get(i.channelId) ?? ""))
				.toLocaleLowerCase("vi")
				.includes(query.trim().toLocaleLowerCase("vi")),
	);
	async function loadFile(file: File) {
		if (file.size > 48000 || !/[.](txt|md)$/i.test(file.name)) {
			fail("Chọn tệp TXT hoặc Markdown tối đa 12.000 ký tự.");
			return;
		}
		try {
			const value = await file.text();
			if (
				!value.trim() ||
				value.length > 12000 ||
				value.includes(String.fromCharCode(0))
			) {
				fail("Kiểm tra văn bản UTF-8, tối đa 12.000 ký tự.");
				return;
			}
			if (
				idea.trim() &&
				!confirm("Thay nội dung đang nhập bằng lời kể từ tệp?")
			)
				return;
			set(value);
			mode(true);
			fail("");
		} catch {
			fail("Không mở được tệp văn bản.");
		}
	}
	async function create(form: HTMLFormElement) {
		if (busy || !idea.trim()) return;
		lock(true);
		fail("");
		try {
			const data = new FormData(form),
				text = idea.trim(),
				channelId = String(data.get("channel"));
			const signature = JSON.stringify([text, channelId]);
			if (attempt.current?.signature !== signature)
				attempt.current = { signature, id: crypto.randomUUID() };
			const itemId = attempt.current.id;
			const title = Array.from(text.split("\n")[0].trim())
				.slice(0, 80)
				.join("")
				.slice(0, 160);
			const cmd = PlannerCommand.parse({
				action: "create",
				channelId,
				itemId,
				title,
				text,
			});
			await request(apiBase, base + "/planner", {
				method: "POST",
				headers: { "Content-Type": "application/json", "X-NextSocial": "1" },
				body: JSON.stringify(cmd),
			});
			const params = new URLSearchParams({
				item: itemId,
				start: script ? "script" : "idea",
				look: String(data.get("look")),
			});
			window.location.assign("/" + base + "/studio?" + params);
		} catch (e) {
			fail(message(e));
			lock(false);
		}
	}
	return (
		<section className={css.home}>
			<div className={css.hero}>
				<div className={css.art} aria-hidden="true">
					<i />
					<i />
					<i />
				</div>
				<div className={css.intro}>
					<strong>NEXTSOCIAL　 /　 AI STUDIO</strong>
					<h2>Hôm nay bạn muốn kể gì?</h2>
					<p>Từ một ý tưởng đến từng khung hình. Bạn quyết định ở mỗi bước.</p>
					{channels.length ? (
						<form
							onSubmit={(e) => {
								e.preventDefault();
								void create(e.currentTarget);
							}}
						>
							<fieldset disabled={busy}>
								<div className={css.actions}>
									{["Ý tưởng", "Lời kể có sẵn"].map((t, i) => (
										<button
											type="button"
											key={t}
											aria-pressed={script === !!i}
											onClick={() => mode(!!i)}
										>
											{t}
										</button>
									))}
									<button type="button" onClick={() => picker.current?.click()}>
										＋ Tệp văn bản
									</button>
									<input
										style={{ display: "none" }}
										type="file"
										ref={picker}
										aria-label="Nhập tệp lời kể"
										accept=".txt,.md"
										onChange={(e) => {
											const file = e.currentTarget.files?.[0];
											e.currentTarget.value = "";
											if (file) void loadFile(file);
										}}
									/>
								</div>
								<textarea
									aria-label="Nội dung video"
									required
									maxLength={12000}
									rows={3}
									value={idea}
									onChange={(e) => set(e.target.value)}
									placeholder={
										script
											? "Dán lời kể đầy đủ. Cách dòng giữa các chương."
											: "Ví dụ, vì sao nhiều người cùng nhớ sai một sự kiện?"
									}
								/>
								<div className={css.actions}>
									<select name="channel" aria-label="Kênh phụ trách">
										{channels.map((c) => (
											<option key={c.id} value={c.id}>
												{c.name}
											</option>
										))}
									</select>
									<select aria-label="Phong cách" name="look">
										{[
											"AI tự chọn",
											"Phim đời thường",
											"Tài liệu cận cảnh",
											"Hoài niệm Việt Nam",
										].map((x, i) => (
											<option value={i} key={x}>
												{x}
											</option>
										))}
									</select>
									<button type="submit" disabled={busy || !idea.trim()}>
										{busy
											? "Đang lưu…"
											: script
												? "Mở phân cảnh →"
												: "Tạo phân cảnh →"}
									</button>
								</div>
							</fieldset>
						</form>
					) : (
						<Link className="primary" href={"/" + base + "/catalog"}>
							Chọn hoặc tạo kênh hoạt động →
						</Link>
					)}
					<small>
						{channels.length
							? "Tạo bản nháp trên kênh đã chọn. Chỉ gửi tới AI sau khi bạn xác nhận."
							: "Cần một kênh hoạt động để tạo dự án."}
					</small>
					{error && <p role="alert">{error}</p>}
				</div>
			</div>
			<div className={css.bar}>
				<h2>{inTrash ? "Thùng rác" : "Dự án của bạn"}</h2>
				{deleted.length > 0 && (
					<button
						type="button"
						className="secondary"
						disabled={busy}
						onClick={() => {
							filter("");
							showTrash(!inTrash);
							more(6);
						}}
					>
						{inTrash ? "Về dự án" : "Thùng rác (" + deleted.length + ")"}
					</button>
				)}
				<input
					type="search"
					aria-label="Tìm dự án"
					placeholder="Tìm theo tên hoặc kênh…"
					value={query}
					onChange={(e) => filter(e.target.value)}
				/>
			</div>
			<div className={css.projects}>
				{items.slice(0, limit).map((i, k) => (
					<div className={css.tile} key={i.itemId}>
						{inTrash ? (
							<article className={css.removed}>
								<strong>{i.title}</strong>
								<small>{channelNames.get(i.channelId)}</small>
								<button
									type="button"
									disabled={busy}
									className="secondary"
									aria-label={"Khôi phục " + i.title}
									onClick={() => void moveProject(i)}
								>
									Khôi phục
								</button>
							</article>
						) : (
							<>
								<Link
									href={"/" + base + "/studio?item=" + i.itemId}
									className={css.project}
									aria-label={
										"Mở dự án " +
										i.title +
										" · " +
										channelNames.get(i.channelId)
									}
								>
									<div className={css.cover} data-color={k % 3}>
										<span>{i.film ? "Bản dựng 60 giây" : "Nội dung"}</span>
										<strong>{channelNames.get(i.channelId)}</strong>
									</div>
									<article>
										<h3>{i.title}</h3>
										<small>
											Phiên bản {i.version} ·{" "}
											{i.approved ? "Nội dung đã duyệt" : "Chờ duyệt nội dung"}
										</small>
									</article>
								</Link>
								<button
									type="button"
									className={css.remove}
									aria-label={"Xóa dự án " + i.title}
									disabled={busy}
									title="Xóa dự án"
									onClick={() => void moveProject(i)}
								>
									<svg
										aria-hidden="true"
										width="17"
										height="17"
										viewBox="0 0 24 24"
										fill="none"
										stroke="currentColor"
										strokeWidth="1.8"
										strokeLinecap="round"
										strokeLinejoin="round"
									>
										<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7" />
									</svg>
								</button>
							</>
						)}
					</div>
				))}
			</div>
			{!items.length && (
				<p>
					{query
						? "Không có dự án phù hợp."
						: "Chưa có dự án. Tạo bản nháp đầu tiên ở trên."}
				</p>
			)}
			{items.length > limit && (
				<button
					type="button"
					className="secondary"
					onClick={() => more(limit + 6)}
				>
					Xem thêm dự án
				</button>
			)}
		</section>
	);
}
