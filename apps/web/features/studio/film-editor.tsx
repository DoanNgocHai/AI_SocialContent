import {
	type FilmScene,
	FilmView,
	filmManifest,
	type PlannerView,
} from "@ns/contracts";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { errorStatus, request } from "../../lib/api";
import { photo, sampleFilm, voice, wav } from "./media/studio-media";
import { StudioAI } from "./studio-ai";

type Item = PlannerView["items"][number];
function Motion({ src, playing }: { src: string; playing: boolean }) {
	const ref = useRef<HTMLVideoElement>(null);
	useEffect(() => {
		const video = ref.current;
		if (!video) return;
		video.currentTime = 0;
		if (playing) void video.play().catch(() => {});
		else video.pause();
	}, [playing]);
	return <video ref={ref} muted playsInline src={src} />;
}
function blank(text: string) {
	const lines = text.split(/\n+/);
	return Array.from({ length: 6 }, (_, i) => ({
		subtitle: lines[i]?.trim().slice(0, 112) ?? "",
		voice: "",
		image: "",
		imageSource: "",
		voiceSource: "",
	}));
}
export function FilmEditor({
	item,
	boardDirty,
	onDirty,
	write,
	dirty,
	mark,
	apiBase,
	base,
	refresh,
	close,
}: {
	item: Item;
	boardDirty: boolean;
	onDirty: (value: boolean) => void;
	write: boolean;
	dirty: boolean;
	mark: (dirty: boolean) => void;
	apiBase: string;
	base: string;
	refresh: () => Promise<void>;
	close: () => void;
}) {
	const [stage, move] = useState(item.film || !write ? 2 : 0);
	const path = `${base}/planner`;
	const [scenes, set] = useState<FilmScene[]>(() => blank(item.text));
	const [caption, captionChange] = useState(item.text);
	const [resetAI, reset] = useState(0);
	const [selected, choose] = useState(0);
	const [busy, work] = useState(item.film);
	const [ready, loaded] = useState(!item.film);
	const [error, fail] = useState("");
	const [rights, allow] = useState(false);
	useEffect(() => {
		if (!dirty) return;
		const warn = (event: BeforeUnloadEvent) => event.preventDefault();
		window.addEventListener("beforeunload", warn);
		return () => window.removeEventListener("beforeunload", warn);
	}, [dirty]);
	const [playing, play] = useState(false);
	const [seconds, time] = useState(0);
	const audio = useRef<HTMLAudioElement | null>(null);
	const clips = useRef(new Map<string, { src: string; file?: File }>());
	useEffect(() => {
		const entries = clips.current;
		return () => {
			for (const { src } of entries.values()) URL.revokeObjectURL(src);
			entries.clear();
		};
	}, []);
	useEffect(() => {
		for (const [id, clip] of clips.current) {
			if (!scenes.some((s) => s.motionHash === id)) {
				URL.revokeObjectURL(clip.src);
				clips.current.delete(id);
			}
		}
	}, [scenes]);
	const scene = scenes[selected];
	const clip = clips.current.get(scene.motionHash ?? "");
	const timeline = filmManifest(scenes);
	const complete = scenes.every((s) => s.image && s.voice && s.subtitle.trim());
	const stop = () => {
		if (audio.current) {
			audio.current.pause();
			URL.revokeObjectURL(audio.current.src);
			audio.current = null;
		}
		play(false);
	};
	useEffect(
		() => () => {
			const player = audio.current;
			if (player) {
				player.pause();
				URL.revokeObjectURL(player.src);
			}
		},
		[],
	);
	useEffect(() => {
		if (!item.film) return;
		const abort = new AbortController();
		request(
			apiBase,
			`${path}/story/${item.itemId}/${item.version}`,
			{ signal: abort.signal },
			20000,
		)
			.then((data) => {
				if (!abort.signal.aborted) {
					const view = FilmView.parse(data);
					set(
						view.scenes.map(({ motion, ...entry }) => {
							if (
								motion &&
								entry.motionHash &&
								!clips.current.has(entry.motionHash)
							) {
								const blob = new Blob(
									[Uint8Array.from(atob(motion), (c) => c.charCodeAt(0))],
									{ type: "video/mp4" },
								);
								clips.current.set(entry.motionHash, {
									src: URL.createObjectURL(blob),
								});
							}
							return entry;
						}),
					);
					loaded(true);
				}
			})
			.catch(() => {
				if (!abort.signal.aborted)
					fail(
						"Không thể tải bản dựng này. Hãy tải lại để kiểm tra phiên bản và quyền.",
					);
			})
			.finally(() => {
				if (!abort.signal.aborted) work(false);
			});
		return () => abort.abort();
	}, [apiBase, path, item.film, item.itemId, item.version]);
	const patch = (values: Partial<FilmScene>) => {
		stop();
		mark(true);
		allow(false);
		set((current) =>
			current.map((s, i) => (i === selected ? { ...s, ...values } : s)),
		);
	};
	async function read(
		file: File | undefined,
		kind: "image" | "voice" | "motion",
	) {
		if (!file) return;
		stop();
		work(true);
		fail("");
		try {
			if (file.size > 15 * 1024 * 1024) throw Error("Tệp vượt quá 15 MB.");
			const name = file.name.slice(0, 160);
			if (kind === "motion") {
				const src = URL.createObjectURL(file);
				try {
					const video = document.createElement("video");
					video.muted = true;
					await new Promise<void>((resolve, reject) => {
						const timer = setTimeout(
							() => reject(Error("Quá thời gian đọc MP4.")),
							8000,
						);
						video.onloadeddata = () => {
							clearTimeout(timer);
							resolve();
						};
						video.onerror = () => {
							clearTimeout(timer);
							reject(Error("Không đọc được MP4. Chọn video H.264."));
						};
						video.src = src;
					});
					if (!(video.duration >= 3 && video.duration <= 10.1))
						throw Error("Chọn clip dài 3–10 giây.");
					const id = crypto.randomUUID();
					clips.current.set(id, { src, file });
					patch({ motionHash: id });
				} catch (e) {
					URL.revokeObjectURL(src);
					throw e;
				}
			} else if (kind === "image") {
				if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
					throw Error("Chọn ảnh JPG, PNG hoặc WebP.");
				patch({
					motionHash: undefined,
					image: await photo(file),
					imageSource: name,
				});
			} else patch({ voice: await voice(file), voiceSource: name });
		} catch (e) {
			fail(
				e instanceof DOMException
					? "Không đọc được tệp. Hãy kiểm tra định dạng."
					: (e as Error).message,
			);
		} finally {
			work(false);
		}
	}
	async function sample() {
		if (boardDirty && !confirm("Bỏ thay đổi phân cảnh chưa lưu để nạp mẫu?"))
			return;
		if (
			dirty &&
			!window.confirm("Thay các chỉnh sửa chưa lưu bằng mẫu cà phê?")
		)
			return;
		stop();
		work(true);
		fail("");
		try {
			set(await sampleFilm());
			reset((n) => n + 1);
			captionChange(item.text);
			mark(true);
			allow(false);
			choose(0);
		} catch {
			fail("Không thể tạo mẫu. Hãy tải lại Video Studio.");
		} finally {
			work(false);
		}
	}
	async function listen(all: boolean) {
		stop();
		fail("");
		const player = new Audio(
			wav(all ? scenes.map((s) => s.voice) : [scene.voice]),
		);
		audio.current = player;
		if (all) choose(0);
		time(all ? 0 : selected * 10);
		player.ontimeupdate = () => {
			if (audio.current === player) {
				if (all) choose(Math.min(5, Math.floor(player.currentTime / 10)));
				time(Math.floor(player.currentTime) + (all ? 0 : selected * 10));
			}
		};
		player.onended = () => {
			if (audio.current === player) stop();
		};
		play(true);
		try {
			await player.play();
		} catch {
			if (audio.current === player) {
				stop();
				fail("Không phát được âm thanh.");
			}
		}
	}
	async function save() {
		if (
			boardDirty &&
			!confirm("Phân cảnh chưa lưu sẽ mất khi lưu bản dựng. Vẫn tiếp tục?")
		)
			return;
		stop();
		work(true);
		fail("");
		try {
			const prepared = [];
			for (const [slot, s] of scenes.entries()) {
				const file = clips.current.get(s.motionHash ?? "")?.file;
				if (!file) {
					prepared.push(s);
					continue;
				}
				const result = await request(
					apiBase,
					`${path}/story/${item.itemId}/${item.version}/motion/${slot}`,
					{
						method: "POST",
						headers: { "Content-Type": "video/mp4", "X-NextSocial": "1" },
						body: file,
					},
					45000,
				);
				prepared.push({ ...s, motionHash: result.motionHash });
			}
			await request(
				apiBase,
				path,
				{
					method: "POST",
					headers: { "Content-Type": "application/json", "X-NextSocial": "1" },
					body: JSON.stringify({
						itemId: item.itemId,
						version: item.version,
						action: "story",
						caption,
						rights,
						scenes: prepared,
					}),
				},
				25000,
			);
			await refresh();
			allow(false);
		} catch (e) {
			fail(
				errorStatus(e) === 422
					? "Kiểm tra MP4 H.264 (3–10 giây), ảnh và giọng đọc rồi lưu lại."
					: errorStatus(e) === 503
						? "Máy đang xử lý clip khác. Hãy thử lưu lại sau."
						: errorStatus(e) === 409
							? "Bản này đã thay đổi. Tải lại trước khi sửa tiếp."
							: "Chưa xác nhận lưu. Kiểm tra ảnh, giọng, quyền và tải lại trước khi thử lại.",
			);
		} finally {
			work(false);
		}
	}
	return (
		<section className="panel film" aria-label="Bản dựng 60 giây">
			{busy && stage !== 0 && <p role="status">Đang xử lý tài nguyên…</p>}
			{error && <p role="alert">{error}</p>}
			{ready && (
				<>
					{write && (
						<>
							<nav aria-label="Các bước dựng video" className="studio-steps">
								{["Kịch bản", "Ảnh và Flow", "Dựng video"].map(
									(name, index) => (
										<button
											type="button"
											key={name}
											disabled={busy || playing}
											aria-pressed={stage === index}
											onClick={() => move(index)}
										>
											<span aria-hidden="true">{index + 1}</span>
											{name}
										</button>
									),
								)}
							</nav>
							<StudioAI
								onDirty={onDirty}
								stage={stage}
								advance={() => move(1)}
								acceptFlow={read}
								key={resetAI}
								apiBase={apiBase}
								base={base}
								item={item}
								scenes={scenes}
								selected={selected}
								locked={busy || playing}
								dirty={dirty}
								work={work}
								choose={choose}
								caption={caption}
								setCaption={(s) => {
									captionChange(s);
									mark(true);
									allow(false);
								}}
								replace={(s) => {
									set(s);
									mark(true);
									allow(false);
								}}
							/>
						</>
					)}
					<div hidden={stage !== 2}>
						{stage === 2 && (
							<div className="row">
								<div>
									<h2>Video dọc · 60 giây</h2>
									<small>6 cảnh × 10 giây · 720 × 1280 · 30 fps</small>
								</div>
								{write && ready && stage === 2 && (
									<button
										className="secondary"
										type="button"
										disabled={busy}
										onClick={sample}
									>
										Dùng mẫu cà phê sữa đá
									</button>
								)}
							</div>
						)}

						<div className="film-strip">
							{scenes.map((s, i) => (
								<button
									key={timeline[i].startMs}
									type="button"
									disabled={busy}
									className="secondary"
									aria-pressed={i === selected}
									aria-label={`Chọn cảnh ${i + 1}`}
									onClick={() => {
										stop();
										choose(i);
									}}
								>
									<span
										style={{
											backgroundImage: s.image
												? `url(data:image/jpeg;base64,${s.image})`
												: undefined,
										}}
									>
										{!s.image && "＋"}
									</span>
									<b>
										0{i + 1}
										{s.motionHash ? " ▶" : ""}
									</b>
									<small>
										{i * 10}–{(i + 1) * 10}s
									</small>
								</button>
							))}
						</div>
						<div className="film-desk">
							<div>
								<div
									className="film-preview"
									style={{
										backgroundImage: scene.image
											? `url(data:image/jpeg;base64,${scene.image})`
											: undefined,
									}}
								>
									{!scene.image && <span>Thêm ảnh dọc</span>}
									{clip && (
										<Motion
											key={selected + clip.src}
											src={clip.src}
											playing={playing}
										/>
									)}
									<strong>{scene.subtitle}</strong>
								</div>
								<div className="row">
									<small>{playing ? seconds : selected * 10} / 60 giây</small>
									{playing ? (
										<button type="button" onClick={stop}>
											Dừng
										</button>
									) : (
										<button
											type="button"
											disabled={!complete || busy}
											onClick={() => listen(true)}
										>
											Xem thử 60 giây
										</button>
									)}
								</div>
							</div>
							<div>
								<h3>
									Cảnh {selected + 1} · {selected * 10}–{(selected + 1) * 10}{" "}
									giây
								</h3>
								<fieldset disabled={!write || busy || playing}>
									<label>
										Phụ đề cảnh {selected + 1}
										<textarea
											key={selected}
											rows={3}
											value={scene.subtitle}
											maxLength={112}
											onChange={(e) =>
												patch({
													...(scene.voiceSource === "Piper vais1000 · vi_VN"
														? { voice: "", voiceSource: "" }
														: {}),
													subtitle: e.target.value.replace(/\p{Cc}/gu, " "),
												})
											}
										/>
									</label>
									<small>
										{scene.subtitle.length}/112 · Phụ đề hiện suốt cảnh. Thay
										bản thu nếu lời thoại thay đổi.
									</small>
									<label>
										Ảnh cảnh {selected + 1}
										<input
											type="file"
											accept="image/jpeg,image/png,image/webp"
											onChange={(e) => {
												void read(e.target.files?.[0], "image");
												e.target.value = "";
											}}
										/>
									</label>
									<small>
										{scene.imageSource ||
											"JPG, PNG hoặc WebP · cắt giữa theo khung 9:16"}
									</small>
									{scene.image && (
										<>
											<div className="row">
												<a
													download={`canh-${selected + 1}.jpg`}
													href={`data:image/jpeg;base64,${scene.image}`}
												>
													Tải ảnh cho Flow
												</a>
												{clip && (
													<button
														className="secondary"
														type="button"
														onClick={() => patch({ motionHash: undefined })}
													>
														Quay về ảnh
													</button>
												)}
											</div>
											<label>
												MP4 cảnh {selected + 1}
												<input
													type="file"
													accept="video/mp4"
													onChange={(e) => {
														void read(e.target.files?.[0], "motion");
														e.target.value = "";
													}}
												/>
											</label>
											<small>
												{clip ? `${clip.file?.name ?? "Đã lưu clip"} · ` : ""}
												H.264 · 3–10 giây · tối đa 15 MB. Cắt giữa 9:16, giữ
												hình cuối đến giây 10 và chỉ dùng giọng cảnh. Thay ảnh
												sẽ bỏ clip.
											</small>
										</>
									)}
									<label>
										Giọng cảnh {selected + 1}
										<input
											type="file"
											accept="audio/*"
											onChange={(e) => {
												void read(e.target.files?.[0], "voice");
												e.target.value = "";
											}}
										/>
									</label>
									<small>
										{scene.voiceSource ||
											"Bản thu tối đa 10 giây · tệp tối đa 15 MB"}
									</small>
								</fieldset>
								<div className="row">
									<button
										type="button"
										className="secondary"
										disabled={!scene.voice || playing || busy}
										onClick={() => listen(false)}
									>
										Nghe cảnh này
									</button>
									<small>
										{
											scenes.filter(
												(s) => s.image && s.voice && s.subtitle.trim(),
											).length
										}
										/6 cảnh đủ dữ liệu
									</small>
								</div>
							</div>
						</div>
						{write && (
							<>
								<label className="film-rights">
									<input
										type="checkbox"
										checked={rights}
										disabled={busy}
										onChange={(e) => allow(e.target.checked)}
									/>
									Tôi có quyền dùng ảnh, clip và giọng đọc, đã kiểm tra phụ đề
									của cả sáu cảnh.
								</label>
								<div className="row">
									<small>
										{dirty
											? "Chưa lưu · Bản mới cần duyệt và đặt lịch lại."
											: "Bản dựng gắn với phiên bản nội dung."}
									</small>
									<button
										type="button"
										disabled={
											!dirty ||
											busy ||
											!rights ||
											!complete ||
											!caption.trim() ||
											playing
										}
										onClick={save}
									>
										Lưu 6 cảnh
									</button>
								</div>
							</>
						)}
						<p>
							<Link
								href={`/${base}/planner?item=${item.itemId}`}
								onNavigate={(event) => {
									if (
										dirty &&
										!window.confirm("Bỏ bản dựng chưa lưu và mở nội dung?")
									)
										event.preventDefault();
								}}
							>
								Mở nội dung, duyệt và đặt lịch →
							</Link>
						</p>
						{!item.film && (
							<button
								type="button"
								disabled={busy}
								className="secondary"
								onClick={() => {
									if (
										!(dirty || boardDirty) ||
										window.confirm("Bỏ thay đổi chưa lưu?")
									)
										close();
								}}
							>
								Quay lại video chữ
							</button>
						)}
					</div>
				</>
			)}
		</section>
	);
}
