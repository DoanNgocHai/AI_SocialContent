import type { PlannerView } from "@ns/contracts";
import Link from "next/link";
import { useState } from "react";
import { platformLabel } from "../catalog/catalog-model";
import { day } from "./console";
import { ProfileBadge } from "./link-profile";

const networks = ["tiktok", "facebook", "youtube"] as const;
const colors = ["#645cee", "#309bea", "#ff687e"];
function Distribution({ view }: { view: PlannerView }) {
	const [range, setRange] = useState(7);
	const days = Array.from({ length: range }, (_, i) =>
		day(new Date(Date.now() + 86400000 * i)),
	);
	const counts = networks.map(() => days.map(() => 0));
	const platforms = new Map(view.channels.map((c) => [c.id, c.platform]));
	for (const slot of view.slots) {
		const d = days.indexOf(day(new Date(slot.at)));
		const platform = platforms.get(slot.channelId);
		if (d >= 0 && platform && slot.status === "SCHEDULED")
			counts[networks.indexOf(platform)][d]++;
	}
	const peak = Math.max(...counts.flat());
	const scale = Math.max(4, Math.ceil(peak / 4) * 4);
	return (
		<article className="panel">
			<div className="row">
				<h2>Lịch theo nền tảng</h2>
				<select
					aria-label="Khoảng thời gian"
					value={range}
					onChange={(e) => setRange(Number(e.target.value))}
				>
					{[7, 14, 30].map((n) => (
						<option key={n} value={n}>
							{n} ngày tới
						</option>
					))}
				</select>
			</div>
			<div className="legend">
				{networks.map((p, i) => (
					<span key={p}>
						<i style={{ background: colors[i] }} />
						{platformLabel[p]} · {counts[i].reduce((a, b) => a + b, 0)}
					</span>
				))}
			</div>
			<div className="plot">
				{[4, 3, 2, 1, 0].map((tick) => (
					<small key={tick}>{(scale * tick) / 4}</small>
				))}
				{peak === 0 ? (
					<p>Chưa có lịch trong {range} ngày tới.</p>
				) : (
					<svg
						role="img"
						aria-label="Số lượt phân phối từng ngày"
						viewBox="0 0 600 200"
						preserveAspectRatio="none"
					>
						{counts.map((series, i) => {
							const points = series
								.map(
									(value, index) =>
										`${(600 * index) / (range - 1)},${200 - (value / scale) * 200}`,
								)
								.join(" ");
							return (
								<g key={networks[i]}>
									<polygon
										points={`0,200 ${points} 600,200`}
										fill={colors[i]}
										opacity=".09"
									/>
									<polyline
										points={points}
										strokeWidth="2.5"
										fill="none"
										stroke={colors[i]}
										strokeDasharray={
											i === 1 ? "7 4" : i === 2 ? "2 3" : undefined
										}
									/>
								</g>
							);
						})}
					</svg>
				)}
			</div>
			<div className="axis">
				{days
					.filter((_, i) => i % Math.ceil(range / 7) === 0)
					.map((d) => (
						<small key={d}>{d.slice(5).split("-").reverse().join("/")}</small>
					))}
			</div>
		</article>
	);
}
export function Overview({ view, base }: { view: PlannerView; base: string }) {
	const campaign = view.campaigns[0];
	const today = day(new Date());
	const scheduled = view.slots.filter((s) => day(new Date(s.at)) === today);
	const review = view.slots.filter((s) => s.status === "NEEDS_REVIEW");
	const paused = view.channels.filter((c) => c.status === "PAUSED");
	const pending = view.items.filter((i) => !i.approved);
	const canCreate = ["OWNER", "ADMIN", "MANAGER", "CREATOR"].includes(
		view.role,
	);
	const cards = [
		{
			label: "Kênh",
			value: view.channels.length,
			path: "channels",
			hint: `${paused.length} tạm dừng`,
		},
		{
			label: "Chiến dịch",
			value: view.campaigns.length,
			path: "campaigns",
			hint: `${view.campaigns.filter((c) => c.paused).length} tạm dừng dựng`,
		},
		{
			label: "Nội dung",
			value: view.items.length,
			path: "planner",
			hint: `${pending.length} chờ duyệt`,
		},
		{
			label: "Lượt phân phối",
			value: view.slots.length,
			path: "calendar",
			hint: `${review.length} cần duyệt lại`,
		},
	];
	return (
		<>
			<div className="metrics">
				{cards.map((card) => (
					<Link
						className="panel"
						key={card.path}
						href={`/${base}/${card.path}`}
					>
						{card.label}
						<strong>{card.value}</strong>
						<small>{card.hint}</small>
					</Link>
				))}
			</div>
			<div className="row">
				<Link href={`/${base}/delivery`}>Trung tâm đăng bài →</Link>
				<span>
					<Link href={`/${base}/operations`}>
						{
							view.slots.filter(
								(s) => !s.confirmedAt && (s.issue || s.preparationError),
							).length
						}{" "}
						lượt có lỗi
					</Link>{" "}
					· {view.slots.filter((s) => s.confirmedAt).length} lượt xác nhận thủ
					công
				</span>
			</div>
			<div className="split">
				<Distribution view={view} />
				<article className="panel">
					<div className="row">
						<h2>Lịch đăng hôm nay</h2>
						<Link href={`/${base}/calendar`}>Lịch đầy đủ →</Link>
					</div>
					{!scheduled.length && (
						<p className="empty">Hôm nay chưa có lịch đăng.</p>
					)}
					{scheduled.slice(0, 4).map((s) => {
						const c = view.channels.find((c) => c.id === s.channelId);
						return (
							<div key={s.channelId + s.at} className="slot">
								<b className={`network ${c?.platform}`}>
									{c?.platform === "facebook"
										? "f"
										: c?.platform === "youtube"
											? "▶"
											: "♪"}
								</b>
								<div>
									<b>{s.title}</b>
									<small>
										{new Date(s.at).toLocaleTimeString("vi-VN", {
											timeZone: "Asia/Ho_Chi_Minh",
											hour: "2-digit",
											minute: "2-digit",
										})}{" "}
										· {c?.name}{" "}
										{s.campaignPaused &&
											!s.confirmedAt &&
											"· Tạm dừng dựng tự động"}
									</small>
								</div>
								<Link href={`/${base}/planner?item=${s.itemId}`}>
									{s.status === "NEEDS_REVIEW" ? "Duyệt lại" : "Chi tiết"}
								</Link>
							</div>
						);
					})}
				</article>
			</div>
			<div className="banner">
				<div>
					<small>{campaign ? "CHIẾN DỊCH GẦN NHẤT" : "CHIẾN DỊCH"}</small>
					<h2>
						{campaign?.name ?? "Lên kế hoạch đa kênh"}{" "}
						{campaign?.paused && "· Tạm dừng dựng"}
					</h2>
					<p>
						{campaign
							? `${campaign.itemIds.length} bài · ${campaign.channelIds.length} kênh · ${campaign.itemIds.length * campaign.channelIds.length} lượt dự kiến`
							: "Chưa có chiến dịch trong workspace."}
					</p>
					<Link href={`/${base}/campaigns`}>
						{campaign || !canCreate ? "Mở kế hoạch →" : "Tạo chiến dịch →"}
					</Link>
				</div>
			</div>
			<article className="panel">
				<div className="row">
					<h2>Kênh trong workspace</h2>
					<Link href={`/${base}/channels`}>Danh sách kênh →</Link>
				</div>
				{!view.channels.length && (
					<p>
						Chưa có kênh. <Link href={`/${base}/catalog`}>Mở danh mục</Link>
					</p>
				)}
				{view.channels.map((c) => (
					<div className="slot" key={c.id}>
						<b className={`network ${c.platform}`}>
							{c.platform === "facebook"
								? "f"
								: c.platform === "youtube"
									? "▶"
									: "♪"}
						</b>
						<div>
							<b>{c.name}</b>
							<small>
								{platformLabel[c.platform]} ·{" "}
								{c.status === "ACTIVE" ? "Hoạt động" : "Tạm dừng"}
							</small>
						</div>
						{c.profile ? (
							<ProfileBadge profile={c.profile} local={c.name} />
						) : (
							c.connection?.status === "EXPIRED" && (
								<span role="alert">Kết nối hết hạn</span>
							)
						)}
						<Link href={`/${base}/channels?q=${encodeURIComponent(c.name)}`}>
							Chi tiết
						</Link>
					</div>
				))}
			</article>
		</>
	);
}
