import type { Storyboard, VideoSkillLibrary } from "@ns/contracts";
import { applyPack, preserveFormat, packs, selectedPack, tasks } from "./index";
import css from "./skills.module.css";

const labels = {
	ideas: "Định hướng",
	story: "Kịch bản",
	shot: "Chỉ đạo hình ảnh và phân cảnh",
};
type Skills = Storyboard["skills"];
export function VideoSkills({
	library,
	base,
	skills,
	locked,
	update,
}: {
	library?: VideoSkillLibrary;
	base: string;
	skills: Skills;
	locked: boolean;
	update: (value: Skills) => void;
}) {
	const basePack = selectedPack(skills);
	const active =
		!skills.source &&
		basePack &&
		tasks.every((k) => basePack[k] === skills[k].instruction)
			? basePack
			: undefined;
	const production = preserveFormat(
		skills.production,
		skills.story.instruction,
	);
	const rows = library?.skills ?? [];
	const match = rows.find(
		(s) =>
			s.skillId === skills.source?.skillId &&
			s.revision === skills.source?.revision &&
			tasks.every((k) => s[k] === skills[k].instruction),
	);
	return (
		<fieldset className={css.panel} disabled={locked}>
			<legend>
				Bộ skill video ·{" "}
				{active?.name ??
					(match ? match.name + " · v" + match.revision : "Tùy chỉnh")}
			</legend>
			<div className={css.choices}>
				{packs.map((pack) => (
					<button
						type="button"
						className="secondary"
						key={pack.name}
						aria-pressed={pack === active}
						onClick={() => {
							if (active === pack) return;
							if (
								!active &&
								!match &&
								!confirm(
									"Thay ba chỉ dẫn tùy chỉnh của video bằng bộ " +
										pack.name +
										"? Các cảnh đã tạo vẫn được giữ.",
								)
							)
								return;
							update(applyPack(pack, skills));
						}}
					>
						{pack.name}
					</button>
				))}
			</div>
			<div className={css.choices}>
				{rows.length > 0 && (
					<select
						aria-label="Mẫu trong workspace"
						value={match ? rows.indexOf(match) : ""}
						onChange={(e) => {
							const pack = rows[Number(e.target.value)];
							if (
								pack &&
								(active ||
									match ||
									confirm("Thay các chỉ dẫn tùy chỉnh bằng mẫu đã chọn?"))
							)
								update(applyPack(pack, skills));
						}}
					>
						<option disabled value="">
							Chọn mẫu trong workspace
						</option>
						{rows.map((s, i) => (
							<option key={s.skillId + s.revision} value={i}>
								{s.name} · v{s.revision}
							</option>
						))}
					</select>
				)}
				{!library && (
					<small>
						Không tải được mẫu của kênh. Kiểm tra lại trước khi lưu.
					</small>
				)}
				<a href={"/" + base + "/video-skills"} target="_blank" rel="noreferrer">
					Quản lý Video Skills ↗
				</a>
			</div>
			<details>
				<summary>Chỉ dẫn AI theo tác vụ</summary>
				{skills.production && (
					<p>
						Nhịp gợi ý {skills.production.pace} giây ·{" "}
						{skills.production.voiceId
							? skills.production.voiceId.startsWith("vieneu:")
								? "Giọng VieNeu của mẫu"
								: "Giọng ElevenLabs của mẫu"
							: "Giọng mặc định"}
						<br />
						{[
							skills.production.cast,
							skills.production.setting,
							skills.production.camera,
							skills.production.motion,
							skills.production.delivery,
						]
							.filter(Boolean)
							.join(" ")}
					</p>
				)}
				{skills.production?.voiceId && (
					<small>
						Sửa riêng chỉ dẫn sẽ tách khỏi mẫu và dùng giọng mặc định.
					</small>
				)}
				<small>
					Áp dụng cho lần tạo tiếp theo. Chỉnh sửa chỉ lưu cùng video này khi
					bạn lưu phân cảnh.
				</small>
				<div className={css.fields}>
					{tasks.map((k) => (
						<label key={k}>
							{labels[k]}
							<textarea
								rows={5}
								maxLength={800}
								minLength={3}
								value={skills[k].instruction}
								onChange={(e) =>
									update({
										...skills,
										source: undefined,
										production: production
											? { ...production, voiceId: undefined }
											: undefined,
										[k]: { ...skills[k], instruction: e.target.value },
									})
								}
							/>
						</label>
					))}
				</div>
			</details>
		</fieldset>
	);
}
