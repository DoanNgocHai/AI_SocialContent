import type { FilmScene } from "@ns/contracts";
import Image from "next/image";
import { useRef, useState } from "react";
import { photo } from "../media/studio-media";
import g from "./image-review.module.css";

type Props = {
	scenes: FilmScene[];
	slot: number;
	choose: (index: number) => void;
	busy: boolean;
	working?: number;
	replace: (s: FilmScene[]) => void;
	video: boolean;
	proceed: (value: boolean) => void;
};
const src = (data: string) => "data:image/jpeg;base64," + data;
export function ImageReview({
	scenes,
	slot,
	choose,
	busy,
	working,
	replace,
	video,
	proceed,
}: Props) {
	const count = scenes.filter((s) => s.image).length;
	const scene = scenes[slot];
	const [edit, open] = useState(false);
	const [previous, remember] = useState<{
		index: number;
		before: FilmScene;
		after: FilmScene;
	}>();
	function change(next: FilmScene) {
		remember({ index: slot, before: scene, after: next });
		replace(scenes.map((s, i) => (i === slot ? next : s)));
		open(false);
	}
	return (
		<section className={g.review} aria-label="Duyệt ảnh phân cảnh">
			<div className={g.header}>
				<h3>
					{video ? "Ảnh thành video" : "Ảnh phân cảnh"}{" "}
					<span>
						{count}/{scenes.length}
					</span>
				</h3>
				{video ? (
					<button type="button" disabled={busy} onClick={() => proceed(false)}>
						Quay lại duyệt ảnh
					</button>
				) : (
					count === scenes.length && (
						<button
							type="button"
							className={g.primary}
							disabled={busy}
							onClick={() => {
								choose(0);
								proceed(true);
							}}
						>
							Dùng bộ ảnh này → Tạo video
						</button>
					)
				)}
			</div>
			<div className={g.strip}>
				{scenes.map((s, i) => (
					<button
						type="button"
						key={String(i * 10) + "s"}
						aria-label={"Cảnh " + (i + 1)}
						aria-pressed={i === slot}
						onClick={() => choose(i)}
						title={s.subtitle}
					>
						<span
							className={g.frame}
							style={
								s.image
									? ({
											"--scene": "url(" + src(s.image) + ")",
										} as React.CSSProperties)
									: undefined
							}
						>
							{s.image ? (
								<Image
									unoptimized
									src={src(s.image)}
									alt={"Ảnh cảnh " + (i + 1)}
									width={180}
									height={320}
								/>
							) : (
								<span>{working === i ? "Đang tạo…" : "Chưa có ảnh"}</span>
							)}
							<b>{String(i + 1).padStart(2, "0")}</b>
						</span>
						<span className={g.line}>{s.subtitle || "Cảnh " + (i + 1)}</span>
					</button>
				))}
			</div>
			{!video && (
				<div className={g.tools}>
					<button
						className="secondary"
						type="button"
						disabled={busy}
						onClick={() => open(true)}
					>
						{scene.image ? "Chỉnh ảnh" : "Thêm ảnh"} cảnh {slot + 1}
					</button>
					{previous?.index === slot && previous.after === scene && (
						<button
							type="button"
							disabled={busy}
							onClick={() => {
								replace(
									scenes.map((s, i) => (i === slot ? previous.before : s)),
								);
								remember(undefined);
							}}
						>
							Hoàn tác chỉnh ảnh
						</button>
					)}
					<small>
						{count === 6
							? "Kiểm tra ảnh trước khi chuyển sang video."
							: "Ảnh mới sẽ hiện ở đúng cảnh. Chọn một cảnh để chỉnh riêng."}
					</small>
				</div>
			)}
			{edit && !busy && (
				<Editor
					key={slot}
					scene={scene}
					slot={slot}
					close={() => open(false)}
					change={change}
				/>
			)}
		</section>
	);
}
function Editor({
	scene,
	slot,
	close,
	change,
}: {
	scene: FilmScene;
	slot: number;
	close: () => void;
	change: (s: FilmScene) => void;
}) {
	const input = useRef<HTMLInputElement>(null);
	const [data, set] = useState(scene.image);
	const [name, rename] = useState(scene.imageSource);
	const [zoom, scale] = useState(100);
	const [x, left] = useState(50);
	const [y, top] = useState(50);
	const [error, fail] = useState("");
	const [loading, wait] = useState(false);
	async function load(file: File) {
		wait(true);
		fail("");
		try {
			if (
				file.size > 15 * 1024 * 1024 ||
				!["image/png", "image/jpeg", "image/webp"].includes(file.type)
			)
				throw Error();
			set(await photo(file));
			rename(file.name.slice(0, 160));
			scale(100);
			left(50);
			top(50);
		} catch {
			fail("Chọn ảnh JPG, PNG hoặc WebP đọc được, tối đa 15 MB.");
		} finally {
			wait(false);
		}
	}
	async function save() {
		if (
			scene.motionHash &&
			!confirm("Đổi ảnh sẽ gỡ clip của cảnh này khỏi bản nháp. Tiếp tục?")
		)
			return;
		wait(true);
		try {
			const result =
				zoom === 100
					? data
					: await photo(
							new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], {
								type: "image/jpeg",
							}),
							x,
							zoom / 100,
							y,
						);
			change({
				...scene,
				image: result,
				imageSource: name,
				motionHash: undefined,
			});
		} catch {
			fail("Không thể lưu ảnh. Hãy thử lại.");
			wait(false);
		}
	}
	return (
		<dialog
			ref={(node) => {
				if (node && !node.open) node.showModal();
			}}
			onCancel={close}
			aria-label={"Chỉnh ảnh cảnh " + (slot + 1)}
			className={g.dialog}
		>
			<div className={g.editor}>
				{data && (
					<div className={g.frame}>
						<Image
							unoptimized
							width={270}
							height={480}
							src={src(data)}
							alt="Xem trước khung hình"
							style={{
								transform: "scale(" + zoom / 100 + ")",
								transformOrigin: x + "% " + y + "%",
							}}
						/>
					</div>
				)}
				<div>
					<h3>Ảnh cảnh {slot + 1}</h3>
					<p>{scene.subtitle}</p>
					<input
						hidden
						ref={input}
						type="file"
						accept="image/jpeg,image/webp,image/png"
						aria-label="Chọn tệp ảnh mới"
						onChange={(e) => {
							const file = e.target.files?.[0];
							if (file) void load(file);
							e.target.value = "";
						}}
					/>
					<button
						type="button"
						disabled={loading}
						onClick={() => input.current?.click()}
					>
						Chọn ảnh từ máy
					</button>
					{data && (
						<>
							<label>
								Thu phóng · {zoom}%
								<input
									type="range"
									min="100"
									max="200"
									value={zoom}
									onChange={(e) => scale(+e.target.value)}
								/>
							</label>
							<label>
								Vị trí ngang
								<input
									type="range"
									disabled={zoom === 100}
									value={x}
									onChange={(e) => left(+e.target.value)}
								/>
							</label>
							<label>
								Vị trí dọc
								<input
									type="range"
									disabled={zoom === 100}
									value={y}
									onChange={(e) => top(+e.target.value)}
								/>
							</label>
						</>
					)}
					{error && <p role="alert">{error}</p>}
					<div className={g.tools}>
						<button type="button" onClick={close} disabled={loading}>
							Hủy
						</button>
						<button
							type="button"
							className={g.primary}
							disabled={
								!data ||
								loading ||
								!!error ||
								(zoom === 100 && data === scene.image)
							}
							onClick={save}
						>
							Dùng ảnh này
						</button>
					</div>
				</div>
			</div>
		</dialog>
	);
}
