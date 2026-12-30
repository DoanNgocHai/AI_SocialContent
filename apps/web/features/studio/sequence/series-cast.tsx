import {
	type SequenceShot,
	type SeriesProfile,
	visibleCast,
} from "@ns/contracts";
import css from "./sequence.module.css";
export function CastEditor({
	profile,
	change,
}: {
	profile: SeriesProfile;
	change: (profile: SeriesProfile) => void;
}) {
	const people = profile.characters ?? [];
	return (
		<div className={css.cast}>
			<div className={css.row}>
				<strong>Nhân vật xuyên suốt · {people.length}/3</strong>
				{people.length < 3 && (
					<button
						type="button"
						className="secondary"
						onClick={() =>
							change({
								...profile,
								characters: [
									...people,
									{
										id: crypto.randomUUID(),
										name: "",
										appearance: "",
										wardrobe: "",
									},
								],
							})
						}
					>
						+ Thêm nhân vật
					</button>
				)}
			</div>
			{people.map((person, i) => (
				<div key={person.id} className={css.person}>
					{(
						[
							["name", "Tên nhân vật", 40, "Mai"],
							[
								"appearance",
								"Đặc điểm nhận diện",
								140,
								"Tóc đen ngang vai, kính tròn bạc",
							],
							[
								"wardrobe",
								"Trang phục và phụ kiện",
								100,
								"Sơ mi xanh nhạt, đồng hồ bên trái",
							],
						] as const
					).map(([key, label, max, placeholder]) => (
						<label key={key}>
							{label} {i + 1}
							<textarea
								rows={key === "name" ? 1 : 2}
								maxLength={max}
								placeholder={placeholder}
								value={person[key]}
								onChange={(e) =>
									change({
										...profile,
										characters: people.map((c) =>
											c.id === person.id
												? {
														...c,
														[key]: e.target.value,
														portrait: key === "name" ? c.portrait : undefined,
													}
												: c,
										),
									})
								}
							/>
						</label>
					))}
					<button
						type="button"
						className="secondary"
						onClick={() => {
							if (
								confirm(
									"Gỡ nhân vật khỏi tập này và các shot đã chọn? Mô tả hình cũ vẫn được giữ.",
								)
							)
								change({
									...profile,
									characters: people.filter((c) => c.id !== person.id),
								});
						}}
					>
						Gỡ nhân vật {i + 1}
					</button>
				</div>
			))}
			{people.length > 0 && (
				<small>
					Dùng tên riêng khác nhau. Studio tìm tên trong mô tả ảnh hoặc lời kể
					khi chưa có mô tả. Nếu không thấy tên, Studio gửi các thẻ để Flow tham
					khảo khi cần.
				</small>
			)}
		</div>
	);
}
export function ShotCast({
	profile,
	shot,
	edit,
}: {
	profile: SeriesProfile;
	shot: SequenceShot;
	edit: (patch: Partial<SequenceShot>) => void;
}) {
	const people = profile.characters ?? [];
	const selected = shot.characters;
	const names = visibleCast(profile, shot)
		.map((c) => c.name.trim())
		.filter(Boolean)
		.join(", ");
	return (
		<details className={css.series}>
			<summary>
				Nhân vật và bối cảnh ·{" "}
				{selected === undefined
					? "Tự động"
					: selected.length
						? names || "Đã chọn"
						: "Không có người"}
			</summary>
			<div className={css.cast}>
				<div className={css.row}>
					<button
						type="button"
						className="secondary"
						aria-pressed={selected === undefined}
						onClick={() => edit({ characters: undefined })}
					>
						Tự động
					</button>
					<button
						type="button"
						className="secondary"
						aria-pressed={selected?.length === 0}
						onClick={() => edit({ characters: [] })}
					>
						Không có người
					</button>
					{people.map((c, i) => (
						<button
							key={c.id}
							type="button"
							className="secondary"
							aria-pressed={selected?.includes(c.id) ?? false}
							onClick={() =>
								edit({
									characters: selected?.includes(c.id)
										? selected.filter((id) => id !== c.id)
										: [...(selected ?? []), c.id],
								})
							}
						>
							{c.name.trim() || "Nhân vật " + (i + 1)}
						</button>
					))}
				</div>
				<small>
					{selected === undefined
						? names
							? "Thẻ tham khảo · " + names
							: "Thêm nhân vật trong Hồ sơ series để chọn riêng cho shot."
						: "Lựa chọn riêng thay thế mô tả nhân vật chung. Kiểm tra mô tả ảnh để tránh mâu thuẫn."}
				</small>
				<label>
					Bối cảnh riêng cho shot
					<textarea
						rows={2}
						value={shot.location ?? ""}
						maxLength={200}
						placeholder={profile.setting || "Để trống để dùng bối cảnh series"}
						onChange={(e) => edit({ location: e.target.value || undefined })}
					/>
				</label>
			</div>
		</details>
	);
}
