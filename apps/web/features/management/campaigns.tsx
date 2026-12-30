import type { PlannerView } from "@ns/contracts";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { type Controls, day } from "./console";

type Campaign = PlannerView["campaigns"][number];
type Draft = { title: string; text: string };
function Drafts({
	posts,
	update,
}: {
	posts: Draft[];
	update?: (posts: Draft[]) => void;
}) {
	const [keys] = useState(() => posts.map(() => crypto.randomUUID()));
	return (
		<div className="drafts">
			{posts.map((post, i) => (
				<div key={keys[i]}>
					<strong>Ngày {i + 1}</strong>
					<input
						aria-label={`Tiêu đề ngày ${i + 1}`}
						readOnly={!update}
						maxLength={160}
						value={post.title}
						onChange={(e) =>
							update?.(
								posts.map((p, index) =>
									index === i ? { ...p, title: e.target.value } : p,
								),
							)
						}
					/>
					<textarea
						aria-label={`Nội dung ngày ${i + 1}`}
						readOnly={!update}
						value={post.text}
						maxLength={12000}
						onChange={(e) =>
							update?.(
								posts.map((p, index) =>
									index === i ? { ...p, text: e.target.value } : p,
								),
							)
						}
					/>
				</div>
			))}
		</div>
	);
}
function NewCampaign({ view, send, source }: Controls & { source?: Campaign }) {
	const copied =
		source?.itemIds.flatMap((id) => {
			const item = view.items.find((i) => i.itemId === id);
			return item ? [{ title: item.title, text: item.text }] : [];
		}) ?? [];
	const [name, setName] = useState(source?.name ?? ""),
		[count, setCount] = useState(copied.length || 30),
		[date, setDate] = useState(day(new Date(Date.now() + 86400000))),
		[time, setTime] = useState("18:30");
	const [ids, setIds] = useState<string[]>(
			source?.channelIds.filter((id) =>
				view.channels.some((c) => c.id === id && c.status === "ACTIVE"),
			) ?? [],
		),
		[posts, setPosts] = useState<Draft[]>(copied),
		[lines, setLines] = useState("");
	const [id] = useState(() => crypto.randomUUID());
	const entries = lines
		.split("\n")
		.map((v) => v.trim())
		.filter(Boolean);
	const start = new Date(`${date}T${time}:00+07:00`);
	return (
		<section className="panel">
			<h2>Tạo chiến dịch</h2>
			<label>
				Chủ đề chiến dịch
				<input
					value={name}
					maxLength={120}
					onChange={(e) => {
						setName(e.target.value);
					}}
				/>
			</label>
			<div className="tools">
				<label>
					Ngày bắt đầu
					<input
						type="date"
						value={date}
						onChange={(e) => setDate(e.target.value)}
					/>
				</label>
				<label>
					Giờ đăng · GMT+7
					<input
						type="time"
						value={time}
						onChange={(e) => setTime(e.target.value)}
					/>
				</label>
				<label>
					Số ngày
					<input
						type="number"
						min={1}
						max={90}
						value={count || ""}
						onChange={(e) => {
							setCount(Number(e.target.value));
							setPosts([]);
						}}
					/>
				</label>
				{[7, 15, 30].map((n) => (
					<button
						key={n}
						className="secondary"
						type="button"
						onClick={() => {
							setCount(n);
							setPosts([]);
						}}
					>
						{n} ngày
					</button>
				))}
			</div>
			<h3>Kênh đích</h3>
			<div className="tools">
				{view.channels.map((c) => (
					<label key={c.id}>
						<input
							type="checkbox"
							disabled={c.status === "PAUSED"}
							checked={ids.includes(c.id)}
							onChange={(e) =>
								setIds(
									e.target.checked
										? [...ids, c.id]
										: ids.filter((id) => id !== c.id),
								)
							}
						/>
						{c.name} · {c.platform}
						{c.status === "PAUSED" ? " (tạm dừng)" : ""}
					</label>
				))}
			</div>
			{!view.channels.length && (
				<p>Thêm kênh trong Danh mục trước khi tạo chiến dịch.</p>
			)}
			<label>
				Nội dung hàng loạt
				<textarea
					rows={4}
					placeholder="Mỗi dòng là một bài. Để trống để tạo khung theo chủ đề."
					value={lines}
					onChange={(e) => {
						setLines(e.target.value);
						setPosts([]);
					}}
				/>
			</label>
			{entries.length > 0 && entries.length !== count && (
				<p role="alert">
					Đã nhập {entries.length} dòng. Cần đủ {count} dòng.
				</p>
			)}
			<p>
				{count} nội dung · {ids.length} kênh · {count * ids.length} lượt phân
				phối
			</p>
			{start.getTime() <= Date.now() && (
				<p role="alert">Chọn thời gian trong tương lai.</p>
			)}
			{posts.length === 0 ? (
				<button
					type="button"
					disabled={
						!name.trim() ||
						!ids.length ||
						ids.length > 50 ||
						!Number.isInteger(count) ||
						count < 1 ||
						count > 90 ||
						(!!entries.length && entries.length !== count)
					}
					onClick={() =>
						setPosts(
							Array.from({ length: count }, (_, i) => {
								const title = `${name} · Ngày ${i + 1}`;
								return { title, text: entries[i] || title };
							}),
						)
					}
				>
					Xem trước
				</button>
			) : (
				<>
					<Drafts posts={posts} update={setPosts} />
					<button
						type="button"
						disabled={
							!(start.getTime() > Date.now()) ||
							!ids.length ||
							ids.length > 50 ||
							posts.some((p) => !p.text.trim() || !p.title.trim())
						}
						onClick={() =>
							send({
								action: "create",
								id,
								name,
								start: start.toISOString(),
								channelIds: ids,
								posts,
							})
						}
					>
						Lưu chiến dịch
					</button>
				</>
			)}
		</section>
	);
}
function Progress({ view, send, campaign }: { campaign: Campaign } & Controls) {
	const [filter, setFilter] = useState("");
	const ids = new Set(campaign.itemIds);
	const channels = view.channels.filter((c) =>
		campaign.channelIds.includes(c.id),
	);
	const names = new Map(channels.map((c) => [c.id, c.name]));
	const active = new Set(
		channels.filter((c) => c.status === "ACTIVE").map((c) => c.id),
	);
	const rows = view.slots.filter(
		(s) =>
			ids.has(s.itemId) &&
			names.has(s.channelId) &&
			(!filter || s.channelId === filter),
	);
	const done = rows.filter((s) => s.confirmedAt).length;
	const errors = rows.filter(
		(s) =>
			!s.confirmedAt &&
			(s.preparation === "FAILED" || s.status === "NEEDS_REVIEW" || s.issue),
	);
	const ready = rows.filter(
		(s) =>
			!s.confirmedAt &&
			s.status === "SCHEDULED" &&
			!s.issue &&
			s.preparation === "READY",
	).length;
	const retry = errors
		.filter(
			(s) =>
				s.status === "SCHEDULED" &&
				active.has(s.channelId) &&
				(s.preparationError === "CHECK_ACCESS" ||
					s.preparationError === "RENDER_FAILED"),
		)
		.map((s) => s.slotId);
	const manage = ["OWNER", "ADMIN", "MANAGER"].includes(view.role);
	return (
		<section aria-label="Tiến độ chiến dịch">
			<div className="row">
				<h3>Tiến độ theo lịch</h3>
				<select
					aria-label="Kênh theo dõi"
					value={filter}
					onChange={(e) => setFilter(e.target.value)}
				>
					<option value="">Tất cả kênh</option>
					{channels.map((c) => (
						<option value={c.id} key={c.id}>
							{c.name}
						</option>
					))}
				</select>
			</div>
			{rows.length ? (
				<>
					<progress
						style={{ width: "100%" }}
						aria-label="Đã có tệp hoặc đã xác nhận"
						max={rows.length}
						value={ready + done}
					/>
					<p>
						{rows.length} lượt · {ready} sẵn sàng · {done} đã xác nhận ·{" "}
						{rows.length - ready - done - errors.length} chờ hoặc đang dựng ·{" "}
						{errors.length} cần xử lý
					</p>
				</>
			) : (
				<p>Chưa có lịch cho lựa chọn này.</p>
			)}
			{campaign.paused && (
				<p>
					Đang tạm dừng dựng tự động cho toàn chiến dịch. Khi tiếp tục, hệ thống
					xử lý cả lịch đã đến hạn.
				</p>
			)}
			{manage && (
				<div className="tools">
					<button
						type="button"
						className="secondary"
						onClick={() =>
							send({
								action: campaign.paused ? "resume" : "pause",
								id: campaign.id,
							})
						}
					>
						{campaign.paused ? "Tiếp tục chiến dịch" : "Tạm dừng chiến dịch"}
					</button>
					<button
						type="button"
						disabled={campaign.paused || !retry.length}
						onClick={() =>
							send({ action: "retry", id: campaign.id, slotIds: retry })
						}
					>
						Thử lại lỗi dựng ({retry.length})
					</button>
				</div>
			)}
			{errors.length > 0 && (
				<details className="delivery">
					<summary>Cần xử lý ({errors.length})</summary>
					{errors.map((s) => (
						<p key={s.slotId}>
							<b>
								{names.get(s.channelId)} · {s.title}
							</b>{" "}
							·{" "}
							{s.status === "NEEDS_REVIEW"
								? "Duyệt và đặt lại lịch"
								: s.preparationError === "CHECK_ACCESS"
									? "Kiểm tra quyền"
									: s.preparationError === "SCENE_LIMIT"
										? "Rút gọn nội dung"
										: s.preparationError
											? "Lỗi dựng video"
											: ""}{" "}
							{s.issue} {!active.has(s.channelId) && " · Kênh tạm dừng"}
						</p>
					))}
				</details>
			)}
		</section>
	);
}
function Review({ view, send, campaign }: { campaign: Campaign } & Controls) {
	const items = campaign.itemIds.map((id) =>
		view.items.find((i) => i.itemId === id),
	);
	const [changes, setChanges] = useState<Draft[]>();
	const [original, setOriginal] =
		useState<{ itemId: string; version: number }[]>();
	const canEdit = ["OWNER", "ADMIN", "MANAGER", "CREATOR"].includes(view.role);
	const plan = ["OWNER", "ADMIN", "MANAGER"].includes(view.role);
	const approve = plan || view.role === "REVIEWER";
	const posts = items.flatMap((i) =>
		i ? [{ itemId: i.itemId, version: i.version }] : [],
	);
	if (posts.length !== items.length)
		return <p>Không đủ quyền xem các bài trong chiến dịch.</p>;
	const drafts =
		changes ??
		items.flatMap((i) => (i ? [{ title: i.title, text: i.text }] : []));
	const approved = items.filter((i) => i?.approved).length;
	return (
		<section className="panel">
			<h2>{campaign.name}</h2>
			<p>
				{new Date(campaign.start).toLocaleString("vi-VN", {
					timeZone: "Asia/Ho_Chi_Minh",
				})}{" "}
				· GMT+7 · {approved}/{items.length} bài đã duyệt ·{" "}
				{items.length * campaign.channelIds.length} lượt phân phối
			</p>
			<p>
				{campaign.channelIds
					.map((id) => view.channels.find((c) => c.id === id)?.name)
					.join(" · ")}
			</p>
			<Progress view={view} send={send} campaign={campaign} />
			<Drafts
				posts={drafts}
				update={
					canEdit
						? (next) => {
								if (!changes) setOriginal(posts);
								setChanges(next);
							}
						: undefined
				}
			/>
			<div className="tools">
				{changes && (
					<button
						type="button"
						onClick={async () => {
							if (
								await send({
									action: "save",
									id: campaign.id,
									posts: (original ?? posts).map((p, i) => ({
										...p,
										...drafts[i],
									})),
								})
							)
								setChanges(undefined);
						}}
					>
						Lưu bản sửa
					</button>
				)}
				{approve && (
					<button
						type="button"
						disabled={!!changes || approved === items.length}
						onClick={() => send({ action: "approve", id: campaign.id, posts })}
					>
						Duyệt toàn bộ
					</button>
				)}
				{plan && (
					<button
						type="button"
						disabled={!!changes || approved !== items.length}
						onClick={() => send({ action: "plan", id: campaign.id, posts })}
					>
						Lên lịch toàn bộ
					</button>
				)}
			</div>
		</section>
	);
}
export function Campaigns({ view, send }: Controls) {
	const [source, setSource] = useState<Campaign>();
	const [selection, setSelection] = useState(
		useSearchParams().has("new") ? "" : (view.campaigns[0]?.id ?? ""),
	);
	const campaign = view.campaigns.find((c) => c.id === selection);
	const create = ["OWNER", "ADMIN", "MANAGER", "CREATOR"].includes(view.role);
	return (
		<>
			<label>
				Chọn chiến dịch
				<select
					value={selection}
					onChange={(e) => {
						setSource(undefined);
						setSelection(e.target.value);
					}}
				>
					<option value="">
						{create ? "Tạo chiến dịch mới" : "Chọn chiến dịch"}
					</option>
					{view.campaigns.map((c) => (
						<option key={c.id} value={c.id}>
							{c.name}
						</option>
					))}
				</select>
			</label>
			{campaign && create && (
				<button
					className="secondary"
					type="button"
					onClick={() => {
						setSource(campaign);
						setSelection("");
					}}
				>
					Sao chép thành chiến dịch mới
				</button>
			)}
			{campaign ? (
				<Review key={campaign.id} campaign={campaign} view={view} send={send} />
			) : (
				create && (
					<NewCampaign
						source={source}
						view={view}
						send={async (cmd) => {
							const ok = await send(cmd);
							if (ok && cmd.action === "create") setSelection(cmd.id);
							return ok;
						}}
					/>
				)
			)}
		</>
	);
}
