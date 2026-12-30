"use client";
import { type CampaignCommand, PlannerView } from "@ns/contracts";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { errorStatus, request } from "../../lib/api";
import { message, platformLabel, statuses } from "../catalog/catalog-model";
import { Library } from "../studio/video-library";
import { Campaigns } from "./campaigns";
import { Delivery } from "./delivery";
import { ProfileBadge } from "./link-profile";
import { Operations } from "./operations";
import { Overview } from "./overview";
import { ChannelMap, ReviewQueue, Studio } from "./sections";

export type Controls = {
	view: PlannerView;
	send: (cmd: CampaignCommand) => Promise<boolean>;
};
export function day(date: Date) {
	return new Date(date.getTime() + 7 * 3600000).toISOString().slice(0, 10);
}
function dateLabel(at: string) {
	return new Date(at).toLocaleString("vi-VN", {
		timeZone: "Asia/Ho_Chi_Minh",
		dateStyle: "short",
		timeStyle: "short",
	});
}
function Agenda({
	view,
	slots,
}: {
	view: PlannerView;
	slots: PlannerView["slots"];
}) {
	return (
		<ul className="agenda">
			{slots.length === 0 && <li>Chưa có lịch trong khoảng này.</li>}
			{slots.map((s) => {
				const channel = view.channels.find((c) => c.id === s.channelId);
				const state = s.confirmedAt
					? "Đã xác nhận thủ công"
					: s.issue || s.preparation === "FAILED"
						? "Cần xử lý"
						: s.status === "NEEDS_REVIEW"
							? "Cần duyệt lại"
							: channel?.status === "PAUSED"
								? "Kênh tạm dừng"
								: s.campaignPaused
									? "Tạm dừng dựng tự động"
									: s.preparation === "READY"
										? "Tệp sẵn sàng"
										: "Chờ xử lý";
				return (
					<li key={s.channelId + s.at}>
						<time dateTime={s.at}>{dateLabel(s.at)}</time>
						<span>
							<strong>{s.title}</strong>
							<small>
								{channel?.name} · v{s.version}
							</small>
						</span>
						<span
							data-state={
								state === "Chờ xử lý" || s.confirmedAt ? "ready" : "offline"
							}
						>
							{state}
						</span>
					</li>
				);
			})}
		</ul>
	);
}
function Calendar({ view }: { view: PlannerView }) {
	const [date, setDate] = useState(day(new Date()));
	const [mode, setMode] = useState("month");
	const [channel, setChannel] = useState("");
	const [status, setStatus] = useState("");
	const anchor = new Date(`${date}T00:00:00Z`);
	if (mode === "week")
		anchor.setUTCDate(anchor.getUTCDate() - ((anchor.getUTCDay() + 6) % 7));
	if (mode === "month") anchor.setUTCDate(1);
	const start = anchor.toISOString().slice(0, 10);
	if (mode === "month") anchor.setUTCMonth(anchor.getUTCMonth() + 1);
	else anchor.setUTCDate(anchor.getUTCDate() + (mode === "week" ? 7 : 1));
	const end = anchor.toISOString().slice(0, 10);
	const slots = view.slots.filter((s) => {
		const d = day(new Date(s.at));
		return (
			(mode === "all" || (d >= start && d < end)) &&
			(!channel || s.channelId === channel) &&
			(!status || status === s.status)
		);
	});
	return (
		<section className="panel">
			<div className="tools">
				<label>
					Ngày xem
					<input
						type="date"
						value={date}
						onChange={(e) => {
							if (e.target.value) setDate(e.target.value);
						}}
					/>
				</label>
				<label>
					Khoảng lịch
					<select value={mode} onChange={(e) => setMode(e.target.value)}>
						<option value="day">Ngày</option>
						<option value="week">Tuần</option>
						<option value="month">Tháng</option>
						<option value="all">Tất cả</option>
					</select>
				</label>
				<label>
					Kênh
					<select value={channel} onChange={(e) => setChannel(e.target.value)}>
						<option value="">Tất cả kênh</option>
						{view.channels.map((c) => (
							<option key={c.id} value={c.id}>
								{c.name}
							</option>
						))}
					</select>
				</label>
				<label>
					Trạng thái
					<select value={status} onChange={(e) => setStatus(e.target.value)}>
						<option value="">Tất cả</option>
						<option value="NEEDS_REVIEW">Cần duyệt lại</option>
						<option value="MANUAL_CONFIRMED">Đã xác nhận thủ công</option>
						<option value="SCHEDULED">Đã lên lịch</option>
					</select>
				</label>
			</div>
			<h3>{slots.length} lượt phân phối · GMT+7</h3>
			<Agenda view={view} slots={slots} />
		</section>
	);
}
function Channels({ view, send, base }: Controls & { base: string }) {
	const initial = useSearchParams().get("q") ?? "";
	const [search, setSearch] = useState(initial);
	useEffect(() => setSearch(initial), [initial]);
	const [platform, setPlatform] = useState(""),
		[selection, setSelection] = useState<string[]>([]);
	const [brand, setBrand] = useState(""),
		[group, setGroup] = useState("");
	const brands = new Map(
		view.channels.flatMap((c) =>
			c.brand ? [[c.brand.id, c.brand.name] as const] : [],
		),
	);
	const groups = new Map(
		view.channels.flatMap((c) => c.groups.map((g) => [g.id, g.name] as const)),
	);
	const rows = view.channels.filter(
		(c) =>
			(!platform || c.platform === platform) &&
			(!brand || c.brand?.id === brand) &&
			(!group || c.groups.some((g) => g.id === group)) &&
			c.name.toLowerCase().includes(search.toLowerCase()),
	);
	const selected = rows
		.filter((c) => selection.includes(c.id))
		.map((c) => c.id);
	const manage = ["OWNER", "ADMIN"].includes(view.role);
	return (
		<section className="panel">
			<div className="tools">
				<label>
					Tìm kênh
					<input
						type="search"
						value={search}
						onChange={(e) => setSearch(e.target.value)}
					/>
				</label>
				{manage && (
					<>
						<label>
							Thương hiệu
							<select value={brand} onChange={(e) => setBrand(e.target.value)}>
								<option value="">Tất cả</option>
								{Array.from(brands, ([id, name]) => (
									<option key={id} value={id}>
										{name}
									</option>
								))}
							</select>
						</label>
						<label>
							Nhóm kênh
							<select value={group} onChange={(e) => setGroup(e.target.value)}>
								<option value="">Tất cả</option>
								{Array.from(groups, ([id, name]) => (
									<option key={id} value={id}>
										{name}
									</option>
								))}
							</select>
						</label>
					</>
				)}
				<label>
					Nền tảng
					<select
						value={platform}
						onChange={(e) => setPlatform(e.target.value)}
					>
						<option value="">Tất cả</option>
						{Object.entries(platformLabel).map(([id, label]) => (
							<option key={id} value={id}>
								{label}
							</option>
						))}
					</select>
				</label>
			</div>
			{manage && (
				<div className="tools">
					<button
						className="secondary"
						type="button"
						onClick={() =>
							setSelection(
								selected.length === rows.length ? [] : rows.map((c) => c.id),
							)
						}
					>
						{selected.length && selected.length === rows.length
							? "Bỏ chọn"
							: "Chọn tất cả"}
					</button>
					{(["ACTIVE", "PAUSED"] as const).map((status) => (
						<button
							type="button"
							key={status}
							disabled={!selected.length || selected.length > 50}
							onClick={async () => {
								if (
									await send({
										action: "channels",
										channelIds: selected,
										status,
									})
								)
									setSelection([]);
							}}
						>
							{status === "ACTIVE" ? "Kích hoạt" : "Tạm dừng"} (
							{selected.length})
						</button>
					))}
				</div>
			)}
			{selected.length > 50 && <p>Chọn tối đa 50 kênh mỗi lần.</p>}
			<ul className="agenda">
				{rows.map((c) => (
					<li key={c.id}>
						<label htmlFor={c.id}>
							{manage && (
								<input
									id={c.id}
									type="checkbox"
									checked={selected.includes(c.id)}
									onChange={(e) =>
										setSelection(
											e.target.checked
												? [...selection, c.id]
												: selection.filter((id) => id !== c.id),
										)
									}
								/>
							)}
							{c.name}
						</label>
						<span>
							{platformLabel[c.platform]} ·{" "}
							{c.brand?.name ?? "Chưa gắn thương hiệu"}
							{c.profile ? (
								<>
									<ProfileBadge profile={c.profile} local={c.name} />
									<Link href={`/${base}/operations#link-${c.id}`}>
										Quản lý liên kết
									</Link>
								</>
							) : (
								manage && (
									<small>
										{c.connection
											? `Tài khoản mô phỏng · ${c.connection.name} · ${statuses[c.connection.status]}`
											: "Kênh thủ công"}
									</small>
								)
							)}
						</span>
						<span data-state={c.status === "ACTIVE" ? "ready" : "offline"}>
							{c.status === "ACTIVE" ? "Hoạt động" : "Tạm dừng"}
						</span>
					</li>
				))}
			</ul>
			{!rows.length && <p>Không có kênh phù hợp.</p>}
		</section>
	);
}

export function Console({
	apiBase,
	workspaceId,
	section,
}: {
	apiBase: string;
	workspaceId: string;
	section: string;
}) {
	const base = `workspaces/${encodeURIComponent(workspaceId)}`,
		path = `${base}/planner`;
	const [view, setView] = useState<PlannerView>(),
		[error, setError] = useState(""),
		[busy, setBusy] = useState(false),
		[notice, setNotice] = useState("");
	useEffect(() => {
		const abort = new AbortController();
		request(apiBase, path, { signal: abort.signal })
			.then((result) => {
				if (!abort.signal.aborted) setView(PlannerView.parse(result));
			})
			.catch((e) => {
				if (!abort.signal.aborted) setError(message(e));
			});
		return () => abort.abort();
	}, [apiBase, path]);
	const [draft, setDraft] = useState(false);
	const polling =
		[
			"overview",
			"calendar",
			"operations",
			"studio",
			"delivery",
			"campaigns",
		].includes(section) &&
		!busy &&
		!(section === "studio" && draft) &&
		view?.slots.some(
			(s) =>
				s.status === "SCHEDULED" &&
				(s.preparation === "PENDING" || s.preparation === "RENDERING"),
		);
	useEffect(() => {
		if (!polling) return;
		const abort = new AbortController();
		let timer: ReturnType<typeof setTimeout>;
		async function refresh() {
			try {
				const next = PlannerView.parse(
					await request(apiBase, path, { signal: abort.signal }),
				);
				if (!abort.signal.aborted) setView(next);
			} catch (e) {
				if (!abort.signal.aborted && [401, 403].includes(errorStatus(e))) {
					setView(undefined);
					setError(message(e));
					return;
				}
			}
			if (!abort.signal.aborted) timer = setTimeout(refresh, 8000);
		}
		timer = setTimeout(refresh, 8000);
		return () => {
			abort.abort();
			clearTimeout(timer);
		};
	}, [polling, apiBase, path]);
	async function send(cmd: CampaignCommand) {
		setBusy(true);
		setError("");
		setNotice("");
		try {
			const result = await request(apiBase, `${path}/batch`, {
				method: "POST",
				headers: { "Content-Type": "application/json", "X-NextSocial": "1" },
				body: JSON.stringify(cmd),
			});
			setNotice(
				{
					create: "Đã lưu chiến dịch.",
					save: "Đã lưu bản sửa.",
					approve: "Đã duyệt nội dung.",
					plan: "Đã cập nhật lịch.",
					channels: "Đã cập nhật kênh.",
					move: "Đã đổi giờ.",
					pause: "Đã tạm dừng chuẩn bị video.",
					resume: "Đã tiếp tục chuẩn bị video.",
					retry: `Đã đưa ${result.affected} lượt vào hàng đợi.`,
					prepare: "Đã bật chuẩn bị tệp.",
					report: "Đã ghi lỗi.",
					confirm: "Đã ghi nhận đăng thủ công.",
				}[cmd.action],
			);
			setView(PlannerView.parse(await request(apiBase, path)));
			return true;
		} catch (e) {
			setError(
				errorStatus(e) === 409
					? "Kiểm tra lịch trùng, thời gian đã qua, kênh tạm dừng hoặc phiên bản đã thay đổi. Tải lại để xem dữ liệu mới nhất."
					: message(e),
			);
			if ([401, 403].includes(errorStatus(e))) setView(undefined);
			return false;
		} finally {
			setBusy(false);
		}
	}
	const titles: Record<string, string> = {
		overview: "Tổng quan",
		map: "Sơ đồ kênh",
		review: "Chờ duyệt",
		studio: "Video Studio",
		campaigns: "Chiến dịch",
		channels: "Quản lý đa kênh",
		calendar: "Lịch phân phối",
		delivery: "Trung tâm đăng bài",
		operations: "Vận hành",
	};
	return (
		<>
			<div className="heading">
				<div>
					<h1>{titles[section]}</h1>
					{section !== "studio" && (
						<small>
							{new Date().toLocaleDateString("vi-VN", {
								timeZone: "Asia/Ho_Chi_Minh",
							})}{" "}
							· {view?.channels.length ?? "…"} kênh · GMT+7
						</small>
					)}
				</div>
				{section === "overview" &&
				view &&
				["OWNER", "ADMIN", "MANAGER", "CREATOR"].includes(view.role) ? (
					<Link className="primary" href={`/${base}/campaigns?new=1`}>
						＋ Tạo mới
					</Link>
				) : (
					<Link
						href={`/${base}/${section === "channels" ? "catalog" : "planner"}`}
					>
						{section === "channels"
							? "Quản lý danh mục"
							: section === "studio"
								? "Mở lịch nội dung →"
								: "Biên tập và xuất video"}
					</Link>
				)}
			</div>
			{error && <p role="alert">{error}</p>}
			{notice && <p role="status">{notice}</p>}
			{!view && !error && <p>Đang tải dữ liệu…</p>}
			{view && (
				<fieldset disabled={busy} className="board">
					{section === "operations" && (
						<Operations key={base} view={view} apiBase={apiBase} base={base} />
					)}
					{section === "overview" && <Overview view={view} base={base} />}
					{section === "map" && <ChannelMap view={view} base={base} />}
					{section === "review" && <ReviewQueue view={view} base={base} />}
					{section === "studio" && (
						<Studio
							key={base}
							dirty={draft}
							mark={setDraft}
							refresh={async (notice?: string) => {
								const next = PlannerView.parse(await request(apiBase, path));
								setView(next);
								setDraft(false);
								setNotice(
									notice ??
										"Đã lưu bản dựng. Kiểm tra phiên bản trước khi duyệt.",
								);
							}}
							view={view}
							base={base}
							apiBase={apiBase}
							workspaceId={workspaceId}
						/>
					)}
					{section === "studio" &&
						["OWNER", "ADMIN", "CREATOR", "MANAGER"].includes(view.role) && (
							<Library key={`library:${base}`} base={base} apiBase={apiBase} />
						)}
					{section === "delivery" && (
						<Delivery apiBase={apiBase} view={view} base={base} send={send} />
					)}
					{section === "calendar" && <Calendar view={view} />}
					{section === "channels" && (
						<Channels view={view} send={send} base={base} />
					)}
					{section === "campaigns" && <Campaigns view={view} send={send} />}
				</fieldset>
			)}
		</>
	);
}
