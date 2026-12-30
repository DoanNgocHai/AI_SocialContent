"use client";
import {
	emptyRules,
	SpeechSettings,
	VideoSkill,
	type VideoSkillAction,
	VideoSkillLibrary,
} from "@ns/contracts";
import { useEffect, useState } from "react";
import { useVieNeu, VoiceGroups } from "./vieneu-voices";
import { errorStatus, request } from "../../lib/api";
import { packs, preserveFormat, tasks } from "../studio/board/video-skills";
import css from "./skill-manager.module.css";

const blank: VideoSkill = {
	production: emptyRules,
	skillId: "",
	revision: 0,
	name: "",
	ideas: "",
	story: "",
	shot: "",
};
const labels = {
	ideas: "Định hướng",
	story: "Kịch bản",
	shot: "Hình ảnh và phân cảnh",
};
function ref(s: VideoSkill) {
	return { skillId: s.skillId, revision: s.revision };
}
export function SkillManager({
	workspaceId,
	apiBase,
}: {
	workspaceId: string;
	apiBase: string;
}) {
	const path = "workspaces/" + workspaceId + "/studio-ai/video-skills";
	const [voices, loadVoices] = useState<SpeechSettings["voices"]>([]);
	const [lib, set] = useState<VideoSkillLibrary>();
	const catalog = useVieNeu(
		apiBase,
		"workspaces/" + workspaceId + "/studio-ai/speech",
		!!lib?.editable,
	);
	const [draft, edit] = useState(blank);
	const [dirty, mark] = useState(false);
	const [busy, lock] = useState(false);
	const [info, note] = useState("");
	const [channel, choose] = useState("");
	useEffect(() => {
		const ctrl = new AbortController();
		request(apiBase, path, { signal: ctrl.signal })
			.then((raw) => {
				if (!ctrl.signal.aborted) {
					const result = VideoSkillLibrary.parse(raw);
					set(result);
					if (result.editable)
						request(
							apiBase,
							"workspaces/" + workspaceId + "/studio-ai/speech",
							{ signal: ctrl.signal },
						)
							.then((v) => loadVoices(SpeechSettings.parse(v).voices))
							.catch(() => loadVoices([]));
					if (result.skills[0]) edit(result.skills[0]);
				}
			})
			.catch((e) => {
				if (!ctrl.signal.aborted)
					note(
						errorStatus(e) === 403
							? "Bạn chưa có quyền xem mẫu."
							: "Không tải được thư viện. Hãy tải lại trang.",
					);
			});
		return () => ctrl.abort();
	}, [apiBase, path, workspaceId]);
	useEffect(() => {
		if (!dirty) return;
		const warn = (e: BeforeUnloadEvent) => {
			e.preventDefault();
			e.returnValue = true;
		};
		window.addEventListener("beforeunload", warn);
		return () => window.removeEventListener("beforeunload", warn);
	}, [dirty]);
	if (!lib) return <p>{info || "Đang tải thư viện…"}</p>;
	const history = lib.skills.filter((s) => s.skillId === draft.skillId);
	const latest = history[0]?.revision ?? 0;
	const selected =
		lib.channels.find((c) => c.id === channel) ?? lib.channels[0];
	const pinned = lib.skills.find(
		(s) =>
			s.skillId === selected?.videoDefault?.skillId &&
			s.revision === selected?.videoDefault?.revision,
	);
	function open(s: VideoSkill) {
		if (dirty && !confirm("Bỏ thay đổi chưa lưu để mở mẫu khác?")) return;
		edit(s);
		mark(false);
		note("");
	}
	async function submit(command: VideoSkillAction) {
		lock(true);
		note("");
		try {
			const data = VideoSkillLibrary.parse(
				await request(apiBase, path, {
					method: "POST",
					headers: { "X-NextSocial": "1", "Content-Type": "application/json" },
					body: JSON.stringify(command),
				}),
			);
			set(data);
			if (command.action === "save") {
				const saved = data.skills.find(
					(s) =>
						s.skillId === command.skillId && s.revision === command.revision,
				);
				if (saved) edit(saved);
				mark(false);
				note("Đã lưu phiên bản " + command.revision + ".");
			} else note("Đã cập nhật mặc định của kênh.");
		} catch (e) {
			note(
				errorStatus(e) === 409
					? "Dữ liệu đã thay đổi. Sao chép chỉnh sửa rồi tải lại trang."
					: "Không lưu được. Kiểm tra quyền và kết nối.",
			);
		} finally {
			lock(false);
		}
	}
	const rules = draft.production ?? emptyRules;
	function adjust(patch: Partial<typeof rules>) {
		edit({ ...draft, production: { ...rules, ...patch } });
		mark(true);
		note("");
	}
	const valid = VideoSkill.safeParse({
		...draft,
		skillId: draft.skillId || "00000000-0000-4000-8000-000000000000",
		revision: latest + 1,
	}).success;
	return (
		<section className={css.wrap}>
			<h1>Video Skills</h1>
			<p>
				Dùng lại chỉ dẫn cho nhiều video. Mỗi lần lưu tạo một phiên bản riêng.
			</p>
			{!lib.editable && <p>Chỉ Owner và Admin được sửa thư viện.</p>}
			<fieldset className={css.layout} disabled={busy}>
				<aside>
					<strong>Thư viện workspace</strong>
					{lib.editable && (
						<button type="button" onClick={() => open(blank)}>
							+ Tạo mẫu
						</button>
					)}
					{lib.skills
						.filter(
							(s, i, list) =>
								list.findIndex((v) => v.skillId === s.skillId) === i,
						)
						.map((s) => (
							<button
								type="button"
								className="secondary"
								key={s.skillId}
								aria-pressed={draft.skillId === s.skillId}
								onClick={() => open(s)}
							>
								{s.name} · v{s.revision}
							</button>
						))}
					{!lib.skills.length && <small>Chưa có mẫu riêng.</small>}
					{lib.editable && (
						<>
							<strong>Tạo từ mẫu có sẵn</strong>
							{packs.map((p) => (
								<button
									className="secondary"
									type="button"
									key={p.name}
									onClick={() =>
										open({
											...blank,
											name: p.name,
											ideas: p.ideas,
											story: p.story,
											shot: p.shot,
											production: p.production,
										})
									}
								>
									{p.name}
								</button>
							))}
						</>
					)}
				</aside>
				<div className={css.form}>
					<div className={css.row}>
						<strong>
							{draft.revision ? "Phiên bản " + draft.revision : "Mẫu mới"}
						</strong>
						{history.length > 0 && (
							<select
								aria-label="Lịch sử phiên bản"
								value={draft.revision}
								onChange={(e) => open(history[Number(e.target.selectedIndex)])}
							>
								{history.map((s) => (
									<option value={s.revision} key={s.revision}>
										v{s.revision} · {s.name}
									</option>
								))}
							</select>
						)}
						{lib.editable && draft.name && (
							<button
								className="secondary"
								type="button"
								onClick={() => {
									edit({
										...draft,
										name: (draft.name + " (bản sao)").slice(0, 80),
										skillId: "",
										revision: 0,
									});
									mark(true);
									note("");
								}}
							>
								Nhân bản
							</button>
						)}
					</div>
					{(["name", ...tasks] as const).map((k) => {
						const props = {
							id: "skill-" + k,
							value: draft[k],
							readOnly: !lib.editable,
							onChange: (e: { target: { value: string } }) => {
								edit({
									...draft,
									production: preserveFormat(draft.production, draft.story),
									[k]: e.target.value,
								});
								mark(true);
								note("");
							},
						};
						return (
							<label key={k} htmlFor={"skill-" + k}>
								{k === "name" ? "Tên mẫu" : labels[k]}
								{k === "name" ? (
									<input maxLength={80} {...props} />
								) : (
									<textarea rows={4} maxLength={800} {...props} />
								)}
							</label>
						);
					})}
					<details className={css.rules}>
						<summary>Quy tắc sản xuất · {rules.pace} giây mỗi cảnh</summary>
						<div className={css.rulesGrid}>
							{(
								["cast", "setting", "camera", "motion", "delivery"] as const
							).map((key, i) => (
								<label key={key}>
									{
										[
											"Nhân vật",
											"Bối cảnh",
											"Góc máy",
											"Chuyển động",
											"Cách viết lời kể",
										][i]
									}
									<textarea
										rows={3}
										maxLength={160}
										value={rules[key]}
										readOnly={!lib.editable}
										onChange={(e) => adjust({ [key]: e.target.value })}
									/>
								</label>
							))}
							<label>
								Nhịp dựng gợi ý
								<select
									disabled={!lib.editable}
									value={rules.pace}
									onChange={(e) =>
										adjust({
											pace: Number(e.target.value) as typeof rules.pace,
										})
									}
								>
									{[2, 4, 6, 8].map((v) => (
										<option key={v} value={v}>
											{v} giây
										</option>
									))}
								</select>
							</label>
							<label>
								Giọng đọc của mẫu
								<select
									disabled={!lib.editable}
									value={rules.voiceId ?? ""}
									onChange={(e) =>
										adjust({ voiceId: e.target.value || undefined })
									}
								>
									<option value="">Theo Cài đặt AI</option>
									{rules.voiceId &&
										!voices.some((v) => v.id === rules.voiceId) &&
										!catalog.voices.some(
											(v) => "vieneu:" + v.id === rules.voiceId,
										) && (
											<option value={rules.voiceId}>
												Giọng đã lưu · cần kiểm tra kết nối
											</option>
										)}
									<optgroup label="ElevenLabs">
										{voices.map((v) => (
											<option value={v.id} key={v.id}>
												{v.name}
											</option>
										))}
									</optgroup>
									<VoiceGroups voices={catalog.voices} prefix="vieneu:" />
								</select>
							</label>
						</div>
						<small>
							Nhịp dựng áp dụng cho phân cảnh linh hoạt mới. Thời lượng thực tế
							theo bản thu. Quản lý giọng tại{" "}
							<a
								href={"/workspaces/" + workspaceId + "/ai?tab=speech"}
								target="_blank"
								rel="noreferrer"
							>
								Cài đặt AI ↗
							</a>
							.
						</small>
					</details>
					{lib.editable && (
						<div className={css.row}>
							<button
								type="button"
								disabled={
									!valid || (!dirty && draft.revision === latest && latest > 0)
								}
								onClick={() =>
									submit({
										action: "save",
										...draft,
										skillId: draft.skillId || crypto.randomUUID(),
										revision: latest + 1,
									})
								}
							>
								Lưu phiên bản {latest + 1}
							</button>
							<small>
								{dirty
									? "Có thay đổi chưa lưu"
									: "Mỗi chỉ dẫn từ 3 đến 800 ký tự."}
							</small>
						</div>
					)}
					<p role="status">{info}</p>
					{selected && (
						<div className={css.pin}>
							<strong>Mặc định cho video mới</strong>
							<select
								aria-label="Kênh mặc định"
								value={selected.id}
								onChange={(e) => {
									choose(e.target.value);
									note("");
								}}
							>
								{lib.channels.map((c) => (
									<option value={c.id} key={c.id}>
										{c.name} · {c.platform}
									</option>
								))}
							</select>
							<span>
								Đang dùng ·{" "}
								{pinned ? pinned.name + " · v" + pinned.revision : "AI tự chọn"}
							</span>
							{lib.editable && (
								<div className={css.row}>
									<button
										type="button"
										disabled={
											!draft.revision ||
											dirty ||
											(draft.skillId === pinned?.skillId &&
												draft.revision === pinned?.revision)
										}
										onClick={() =>
											submit({
												action: "pin",
												channelId: selected.id,
												previous: selected.videoDefault,
												target: ref(draft),
											})
										}
									>
										Đặt làm mặc định
									</button>
									{pinned && (
										<button
											type="button"
											className="secondary"
											onClick={() =>
												submit({
													action: "pin",
													channelId: selected.id,
													previous: selected.videoDefault,
													target: null,
												})
											}
										>
											Bỏ mặc định
										</button>
									)}
								</div>
							)}
						</div>
					)}
				</div>
			</fieldset>
		</section>
	);
}
