import { type PlannerView, storyboard } from "@ns/contracts";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { platformLabel } from "../catalog/catalog-model";
import { VideoExport } from "../planner/video-export";
import { FilmEditor } from "../studio/film-editor";
import { StudioHome } from "../studio/studio-home";
import { ProfileBadge } from "./link-profile";

type Props = { view: PlannerView; base: string };

export function ChannelMap({ view, base }: Props) {
	const brands = new Map(
		view.channels.map((c) => [
			c.brand?.id,
			c.brand?.name ?? "Chưa gắn thương hiệu",
		]),
	);
	return (
		<article className="panel hierarchy">
			{!brands.size && (
				<p>
					Chưa có kênh. <Link href={`/${base}/catalog`}>Mở danh mục</Link>
				</p>
			)}
			{Array.from(brands, ([id, name]) => (
				<section key={id ?? "none"}>
					<h2>{name}</h2>
					<div className="tiles">
						{view.channels
							.filter((c) => c.brand?.id === id)
							.map((c) => (
								<Link
									key={c.id}
									className="panel"
									href={`/${base}/channels?q=${encodeURIComponent(c.name)}`}
								>
									<b className={`network ${c.platform}`}>
										{c.platform === "facebook"
											? "f"
											: c.platform === "youtube"
												? "▶"
												: "♪"}
									</b>
									<h3>{c.name}</h3>
									<small>
										{platformLabel[c.platform]} ·{" "}
										{c.status === "ACTIVE" ? "Hoạt động" : "Tạm dừng"}
									</small>
									{c.profile ? (
										<ProfileBadge profile={c.profile} local={c.name} />
									) : (
										["OWNER", "ADMIN"].includes(view.role) && (
											<small>
												{c.connection ? "Mô phỏng" : "Kênh thủ công"}
											</small>
										)
									)}
									{c.groups.map((g) => (
										<span key={g.id} className="policy">
											{g.name}
										</span>
									))}
								</Link>
							))}
					</div>
				</section>
			))}
		</article>
	);
}
export function ReviewQueue({ view, base }: Props) {
	const pending = view.items.filter((i) => !i.approved);
	return (
		<article className="panel">
			<h2>{pending.length} nội dung chờ duyệt</h2>
			{!pending.length && <p>Chưa có bản thảo cần duyệt.</p>}
			{pending.map((item) => (
				<div key={item.itemId} className="slot">
					<div>
						<b>
							{item.title} · v{item.version}
						</b>
						<small>
							{view.channels.find((c) => c.id === item.channelId)?.name}
						</small>
					</div>
					<Link href={`/${base}/planner?item=${item.itemId}`}>
						Xem bản thảo
					</Link>
				</div>
			))}
		</article>
	);
}
export function Studio(props: Parameters<typeof Project>[0]) {
	const item = useSearchParams().get("item");
	if (
		!item &&
		["OWNER", "ADMIN", "MANAGER", "CREATOR"].includes(props.view.role)
	)
		return (
			<StudioHome
				refresh={props.refresh}
				view={props.view}
				base={props.base}
				apiBase={props.apiBase}
			/>
		);
	const active = props.view.items.filter((i) => !i.studioDeletedAt);
	if (item && !active.some((i) => i.itemId === item))
		return (
			<article className="panel">
				<p>Không tìm thấy dự án trong workspace này.</p>
				<Link href={"/" + props.base + "/studio"}>Về danh sách dự án</Link>
			</article>
		);
	return (
		<Project key={item} {...props} view={{ ...props.view, items: active }} />
	);
}
function Project({
	view,
	base,
	apiBase,
	workspaceId,
	dirty,
	mark,
	refresh,
}: Props & {
	apiBase: string;
	workspaceId: string;
	dirty: boolean;
	mark: (dirty: boolean) => void;
	refresh: (notice?: string) => Promise<void>;
}) {
	const initial = useSearchParams().get("item");
	const [editing, edit] = useState(true);
	const [boardDirty, onDirty] = useState(false);
	const [id, setId] = useState(
		view.items.find((i) => i.itemId === initial)?.itemId ??
			view.items[0]?.itemId ??
			"",
	);
	const [index, setIndex] = useState(0);
	const item = view.items.find((i) => i.itemId === id);
	if (!item)
		return (
			<article className="panel">
				<p>Chưa có nội dung để dựng video.</p>
				<Link href={`/${base}/planner`}>Mở biên tập →</Link>
			</article>
		);
	const scenes = storyboard(item.text);
	const slots = view.slots.filter(
		(s) => s.itemId === id && s.status === "SCHEDULED",
	);
	const canRender = ["OWNER", "ADMIN", "MANAGER", "CREATOR"].includes(
		view.role,
	);
	return (
		<>
			<article className="panel studio-picker">
				<Link
					href={"/" + base + "/studio"}
					onClick={(e) => {
						if (
							(boardDirty || dirty) &&
							!confirm("Bỏ thay đổi chưa lưu để về dự án?")
						)
							e.preventDefault();
						else mark(false);
					}}
				>
					← Dự án
				</Link>
				<label>
					<span>Chọn nội dung</span>
					<select
						value={id}
						onChange={(e) => {
							if (
								(dirty || boardDirty) &&
								!window.confirm("Bỏ thay đổi chưa lưu để đổi nội dung?")
							)
								return;
							mark(false);
							const nextId = e.target.value;
							window.history.replaceState(
								null,
								"",
								"/" + base + "/studio?item=" + nextId,
							);
							setId(nextId);
							setIndex(0);
							onDirty(false);
							edit(true);
						}}
					>
						{view.items.map((i) => (
							<option key={i.itemId} value={i.itemId}>
								{i.title} · v{i.version}
							</option>
						))}
					</select>
				</label>
				<div className="row">
					<small>
						{dirty || boardDirty
							? "Chưa lưu"
							: item.approved
								? "Đã duyệt"
								: "Chờ duyệt"}{" "}
						·{" "}
						{item.film
							? "Ảnh và giọng đọc"
							: editing && canRender
								? "Video dọc"
								: "Thẻ chữ"}
					</small>
					{!item.film && !editing && canRender && (
						<button type="button" onClick={() => edit(true)}>
							Tạo video 60 giây
						</button>
					)}
				</div>
			</article>
			{item.film || (editing && canRender) ? (
				<FilmEditor
					boardDirty={boardDirty}
					onDirty={onDirty}
					key={`${id}:${item.version}`}
					item={item}
					base={base}
					apiBase={apiBase}
					write={canRender}
					dirty={dirty}
					mark={mark}
					close={() => {
						mark(false);
						onDirty(false);
						edit(false);
					}}
					refresh={refresh}
				/>
			) : (
				<div className="split">
					<article className="panel">
						<h3>Kịch bản · {scenes.length * 4} giây</h3>
						<div className="sceneList">
							{scenes.map((scene, i) => (
								<button
									type="button"
									key={scene.startMs}
									className="secondary"
									aria-pressed={i === index}
									onClick={() => setIndex(i)}
								>
									<b>
										Cảnh {i + 1} · {scene.startMs / 1000}s
									</b>
									<br />
									{scene.text}
								</button>
							))}
						</div>
						<p>
							<Link href={`/${base}/planner?item=${id}`}>
								Sửa nội dung và lịch →
							</Link>
						</p>
					</article>
					<article className="panel">
						<h2>Xem trước cảnh {index + 1}</h2>
						<div className="portrait">{scenes[index]?.text}</div>
					</article>
				</div>
			)}
			<details className="panel studio-export">
				<summary>Xuất theo lịch</summary>
				{!item.approved ? (
					<p>Cần duyệt phiên bản này.</p>
				) : !slots.length ? (
					<p>Đặt lịch để xuất video theo kênh.</p>
				) : (
					canRender &&
					slots.map((s) => (
						<div key={s.channelId + s.at}>
							<h3>
								{view.channels.find((c) => c.id === s.channelId)?.name} ·{" "}
								{new Date(s.at).toLocaleString("vi-VN")}
							</h3>
							{s.campaignPaused && (
								<p>Tạm dừng dựng tự động. Có thể xuất thủ công.</p>
							)}
							<VideoExport
								key={s.version}
								slot={s}
								apiBase={apiBase}
								workspaceId={workspaceId}
							/>
						</div>
					))
				)}
			</details>
		</>
	);
}
