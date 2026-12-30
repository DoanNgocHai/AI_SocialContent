import {
	BoardAsset,
	BoardSave,
	PlannerCommand,
	type PlannerView,
	type SeriesProfile,
	VideoSkillLibrary,
} from "@ns/contracts";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { request } from "../../lib/api";
import { message } from "../catalog/catalog-model";
import { initial } from "./board/initial";
import { applyPack, packs } from "./board/video-skills";
import { CharacterDesigner, type Design } from "./sequence/character-designer";
import { CharacterLibrary } from "./sequence/character-library";
import { CharacterSheet } from "./sequence/character-sheet";
import { characterLook } from "./sequence/character-skill";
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
	const [character, pick] = useState<Design & { series?: SeriesProfile }>();
	const [style, chooseStyle] = useState("");
	const [library, load] = useState<VideoSkillLibrary | null>();
	const looks = [
		"Theo kênh",
		"Phim đời thường",
		"Tài liệu cận cảnh",
		"Hoài niệm Việt Nam",
	];
	useEffect(() => {
		const ctrl = new AbortController();
		request(apiBase, base + "/studio-ai/video-skills", { signal: ctrl.signal })
			.then((raw) => VideoSkillLibrary.parse(raw))
			.then((lib) => {
				if (!ctrl.signal.aborted) load(lib);
			})
			.catch(() => {
				if (!ctrl.signal.aborted) load(null);
			});
		return () => ctrl.abort();
	}, [apiBase, base]);
	const selected =
		library?.skills.find(
			(v) => style === "skill:" + v.skillId + ":" + v.revision,
		) ?? packs.find((v) => v.production.packId === style);
	const [idea, set] = useState("");
	const [script, mode] = useState(false);
	const [query, filter] = useState("");
	const [error, fail] = useState("");
	const [busy, lock] = useState(false);
	const picker = useRef<HTMLInputElement>(null);
	const attempt = useRef<{
		signature: string;
		id: string;
		created?: boolean;
	} | null>(null);
	const channels = view.channels.filter((c) => c.status === "ACTIVE");
	const [channel, setChannel] = useState("");
	const currentChannel =
		channels.find((c) => c.id === channel)?.id ?? channels[0]?.id;
	const source = view.items.find(
		(i) => !i.studioDeletedAt && i.channelId === currentChannel,
	);
	const sourcePath = source
		? base + "/studio-ai/board/" + source.itemId + "/" + source.version
		: undefined;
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
		if ((style === "custom" && !character) || busy || !style || !idea.trim())
			return;
		if (!script && (idea.trim().length > 500 || idea.trim().length < 2)) {
			fail(
				"Chủ đề cần từ 2 đến 500 ký tự. Với lời kể dài, chọn Lời kể có sẵn.",
			);
			return;
		}
		lock(true);
		fail("");
		try {
			const data = new FormData(form),
				text = idea.trim(),
				channelId = String(data.get("channel"));
			const signature = JSON.stringify([text, channelId]);
			if (attempt.current?.signature !== signature)
				attempt.current = { signature, id: crypto.randomUUID() };
			const current = attempt.current;
			const itemId = current.id;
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
			const post = (path: string, body: unknown) =>
				request(apiBase, path, {
					method: "POST",
					headers: { "Content-Type": "application/json", "X-NextSocial": "1" },
					body: JSON.stringify(body),
				});
			const custom = style === "custom" ? character : undefined;
			const tep = style === "tep" || !!custom;
			const profile = tep ? await import("./sequence/tep-profile") : undefined;
			const dataJpg = custom ? custom.data : await profile?.portraitData();
			if (!current.created) {
				await post(base + "/planner", cmd);
				current.created = true;
			}
			if (style !== "0") {
				const path = base + "/studio-ai/board/" + itemId + "/1";
				const draft = initial(script ? title : text, "manual");
				const pin = library?.channels.find(
					(c) => c.id === channelId,
				)?.videoDefault;
				const channelPack = library?.skills.find(
					(v) => v.skillId === pin?.skillId && v.revision === pin.revision,
				);
				const pack = tep
					? packs.find((p) => p.production.packId === "explain@1")
					: (selected ?? channelPack);
				if (pack) draft.skills = applyPack(pack, draft.skills);
				draft.sequence = {
					source: script ? text : "",
					shots: [],
					pace: draft.skills.production?.pace ?? 4,
				};
				draft.style = looks[Number(style)] ?? "";
				if (profile) {
					const digest = dataJpg
						? BoardAsset.parse(
								await post(path + "/image", {
									mime: "image/jpeg",
									data: dataJpg,
								}),
							).digest
						: undefined;
					const series = custom?.series ?? profile.curiousProfile();
					if (!series.characters?.[0]) throw Error();
					const lead = series.characters[0];
					if (custom && !custom.series) {
						series.look = characterLook;
						lead.name = custom.name;
						lead.appearance = custom.appearance;
						lead.wardrobe = "";
						series.name = lead.name + " khám phá";
					}
					if (!custom?.series) lead.portrait = digest;
					draft.sequence.series = series;
					draft.style = "Hoạt hình 2D · " + series.name;
					draft.goal =
						"Nhân vật chính quan sát, đặt câu hỏi, tự thử rồi giải thích bằng hình ảnh.";
				}
				await post(path, BoardSave.parse({ revision: 0, board: draft }));
			}
			const params = new URLSearchParams({
				item: itemId,
				start: script ? "script" : "idea",
				look: looks[Number(style)] ? style : "0",
			});
			window.location.assign("/" + base + "/studio?" + params);
		} catch (e) {
			fail(
				attempt.current?.created
					? "Đã tạo dự án nhưng chưa xác nhận lưu phong cách. Giữ nguyên nội dung và thử lại hoặc mở dự án để kiểm tra."
					: message(e),
			);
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
					<h2>Bạn muốn kể chuyện theo cách nào?</h2>
					<p>Chọn phong cách, sau đó nhập chủ đề hoặc dùng lời kể có sẵn.</p>
					{channels.length ? (
						<form
							onSubmit={(e) => {
								e.preventDefault();
								void create(e.currentTarget);
							}}
						>
							<fieldset disabled={busy}>
								<div className={css.setup}>
									<label>
										1 · Phong cách
										<select
											aria-label="Phong cách"
											name="look"
											value={style}
											required
											onChange={(e) => {
												chooseStyle(e.target.value);
												fail("");
											}}
										>
											<option value="" disabled>
												Chọn phong cách video
											</option>
											<option value="tep">Hoạt hình 2D · Tép khám phá</option>
											<option value="custom">
												Hoạt hình 2D · Tự thiết kế nhân vật
											</option>
											<option value="0">Theo kênh · Mặc định</option>
											<optgroup label="Video Skills">
												{packs.map((pack) => (
													<option
														key={pack.production.packId}
														value={pack.production.packId}
													>
														{pack.name}
													</option>
												))}
											</optgroup>
											{library?.skills.length ? (
												<optgroup label="Mẫu trong workspace">
													{library.skills.map((skill) => (
														<option
															key={skill.skillId}
															value={
																"skill:" + skill.skillId + ":" + skill.revision
															}
														>
															{skill.name} · v{skill.revision}
														</option>
													))}
												</optgroup>
											) : null}
											<optgroup label="Phong cách hình ảnh">
												{looks.slice(1).map((x, i) => (
													<option value={i + 1} key={x}>
														{x}
													</option>
												))}
											</optgroup>
										</select>
									</label>
									<label>
										Kênh phụ trách
										<select
											name="channel"
											aria-label="Kênh phụ trách"
											value={currentChannel}
											onChange={(e) => {
												setChannel(e.target.value);
												pick(undefined);
											}}
										>
											{channels.map((c) => (
												<option key={c.id} value={c.id}>
													{c.name}
												</option>
											))}
										</select>
									</label>
								</div>
								{library === null && (
									<span role="status">
										Không tải được mẫu workspace. Bạn vẫn có thể chọn mẫu có
										sẵn.
									</span>
								)}
								{style === "custom" && (
									<>
										{" "}
										<CharacterLibrary
											key={sourcePath ?? currentChannel}
											apiBase={apiBase}
											path={sourcePath}
											selected={character?.series}
											choose={(series) => {
												const lead = series.characters?.[0];
												if (lead)
													pick({
														name: lead.name,
														appearance: [lead.appearance, lead.wardrobe]
															.filter(Boolean)
															.join(" "),
														series,
													});
											}}
										/>
										<CharacterDesigner
											key={currentChannel}
											apiBase={apiBase}
											root={base + "/studio-ai"}
											initial={character?.series ? undefined : character}
											apply={pick}
										/>{" "}
										<div className={css.hint} role="status">
											{character
												? "Đã chọn " +
													character.name +
													" · " +
													character.appearance +
													(character.data ||
													character.series?.characters?.[0]?.portrait
														? " · Có ảnh mẫu"
														: " · Chỉ mô tả")
												: "Đặt tên, mô tả rồi chọn mẫu để bắt đầu."}
										</div>
									</>
								)}
								{style === "custom" &&
									character &&
									(character.data ||
										character.series?.characters?.[0]?.portrait) && (
										<CharacterSheet
											key={
												character.series?.characters?.[0]?.portrait ??
												character.name + character.appearance
											}
											apiBase={apiBase}
											root={base + "/studio-ai"}
											path={sourcePath}
											name={character.name}
											data={character.data}
											digest={character.series?.characters?.[0]?.portrait}
										/>
									)}
								{style && style !== "custom" && (
									<div className={css.hint} role="status">
										{style === "tep"
											? "Tép đặt câu hỏi, thử nghiệm rồi giải thích. Studio dùng mẫu nhân vật 2D có sẵn và giọng mặc định."
											: ((selected && "direction" in selected
													? selected.direction
													: selected?.story.slice(0, 170)) ??
												"Dùng chỉ dẫn của kênh hoặc để AI tự chọn khi chưa có mẫu.")}
									</div>
								)}
								<fieldset
									disabled={!style || (style === "custom" && !character)}
								>
									<legend>2 · Nội dung</legend>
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
										<button
											type="button"
											onClick={() => picker.current?.click()}
										>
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
												: style === "tep"
													? "Ví dụ, vì sao nước biển lại mặn?"
													: "Ví dụ, vì sao nhiều người cùng nhớ sai một sự kiện?"
										}
									/>
									<div className={css.actions}>
										<button
											type="submit"
											disabled={busy || !style || !idea.trim()}
										>
											{busy
												? "Đang lưu…"
												: script
													? "Mở phân cảnh →"
													: "Tạo phân cảnh →"}
										</button>
									</div>
								</fieldset>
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
