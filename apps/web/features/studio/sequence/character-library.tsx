import { SeriesLibrary, type SeriesProfile } from "@ns/contracts";
import { useEffect, useState } from "react";
import { request } from "../../../lib/api";
import css from "./character-designer.module.css";
import { Frame } from "./sequence-gallery";
export function CharacterLibrary({
	apiBase,
	path,
	selected,
	choose,
}: {
	apiBase: string;
	path?: string;
	selected?: SeriesProfile;
	choose: (profile: SeriesProfile) => void;
}) {
	const [profiles, set] = useState<SeriesProfile[] | null>();
	const [limit, show] = useState(4);
	const [query, search] = useState("");
	useEffect(() => {
		if (!path) return;
		const ctrl = new AbortController();
		request(apiBase, path + "/series", { signal: ctrl.signal })
			.then((raw) => {
				const rows = SeriesLibrary.parse(raw);
				if (!ctrl.signal.aborted)
					set(rows.filter((p) => p.curious && p.characters?.[0]?.name.trim()));
			})
			.catch(() => {
				if (!ctrl.signal.aborted) set(null);
			});
		return () => ctrl.abort();
	}, [apiBase, path]);
	const matches = profiles?.filter((p) =>
		(p.name + " " + p.characters?.[0]?.name)
			.toLocaleLowerCase("vi")
			.includes(query.trim().toLocaleLowerCase("vi")),
	);
	return (
		<section className={css.panel} aria-label="Thư viện nhân vật">
			<strong>Nhân vật đã lưu trên kênh</strong>
			{!path || profiles?.length === 0 ? (
				<span>
					Chưa có nhân vật 2D. Mẫu bạn chọn sẽ được lưu cùng dự án khi tạo phân
					cảnh.
				</span>
			) : profiles === null ? (
				<span role="alert">
					Không tải được thư viện. Bạn vẫn có thể thiết kế nhân vật mới.
				</span>
			) : profiles === undefined ? (
				<span role="status">Đang tải nhân vật…</span>
			) : (
				<>
					<span>
						Chọn lại hồ sơ series để giữ nguyên nhân vật, trang phục và bối
						cảnh. Không cần tạo lại ảnh.
					</span>
					{profiles.length > 4 && (
						<input
							type="search"
							aria-label="Tìm nhân vật"
							placeholder="Tìm nhân vật hoặc series"
							value={query}
							onChange={(e) => {
								search(e.target.value);
								show(4);
							}}
						/>
					)}
					<div className={css.samples}>
						{matches?.slice(0, limit).map((p) => {
							const hero = p.characters?.[0];
							if (!hero) return null;
							return (
								<button
									key={p.name}
									type="button"
									className="secondary"
									aria-pressed={p.name === selected?.name}
									aria-label={"Dùng lại " + p.name}
									onClick={() => choose(p)}
								>
									{hero.portrait ? (
										<Frame
											path={path}
											apiBase={apiBase}
											digest={hero.portrait}
										/>
									) : (
										<span>Chỉ mô tả</span>
									)}
									{p.name === selected?.name ? "✓ " : ""}
									{p.name}
								</button>
							);
						})}
					</div>
					{!matches?.length && <span>Không tìm thấy nhân vật.</span>}
					{(matches?.length ?? 0) > limit && (
						<button
							type="button"
							className="secondary"
							onClick={() => show(limit + 4)}
						>
							Xem thêm nhân vật
						</button>
					)}
				</>
			)}
		</section>
	);
}
