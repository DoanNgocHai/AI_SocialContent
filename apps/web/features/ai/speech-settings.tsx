"use client";
import {
	BoardVoice,
	type SpeechAction,
	SpeechSettings,
	speechSample,
} from "@ns/contracts";
import { useCallback, useEffect, useRef, useState } from "react";
import { errorStatus, request } from "../../lib/api";
import { useVieNeu, VieNeuPicker } from "./vieneu-voices";
import { wav } from "../studio/media/studio-media";
export function SpeechPanel({
	apiBase,
	path,
}: {
	apiBase: string;
	path: string;
}) {
	const [view, set] = useState<SpeechSettings>();
	const [vie, offer] = useState(false);
	const catalog = useVieNeu(apiBase, path, vie);
	const [candidate, pick] = useState<string>();
	const chosen =
		candidate ??
		(catalog.voices.some((v) => v.id === view?.vieNeu?.id)
			? view?.vieNeu?.id
			: catalog.voices.find((v) => v.id === "duyen-ha-my")?.id) ??
		catalog.voices[0]?.id ??
		"";
	const [voice, select] = useState("");
	const [model, choose] = useState("eleven_flash_v2_5");
	const [url, play] = useState("");
	const [busy, lock] = useState(false);
	const [note, say] = useState("");
	const player = useRef<HTMLAudioElement>(null);
	useEffect(() => {
		const audio = player.current;
		if (!audio || !url) return;
		void audio.play().catch(() => {
			if (audio.src === url)
				say("Bản nghe thử đã sẵn sàng. Nhấn phát bên dưới để nghe.");
		});
	}, [url]);
	const token = useRef<HTMLInputElement>(null);
	const show = useCallback((row: SpeechSettings) => {
		set(row);
		offer(!!row.vieNeu);
		pick(undefined);
		select(row.voiceId ?? "");
		choose(row.model);
		play("");
	}, []);
	useEffect(() => {
		const ctrl = new AbortController();
		request(apiBase, path, { signal: ctrl.signal })
			.then((raw) => show(SpeechSettings.parse(raw)))
			.catch(() => {
				if (!ctrl.signal.aborted) say("Không tải được cài đặt giọng đọc.");
			});
		return () => ctrl.abort();
	}, [apiBase, path, show]);
	useEffect(
		() => () => {
			if (url) URL.revokeObjectURL(url);
		},
		[url],
	);
	async function act(action: SpeechAction["action"] | "preview") {
		if (!view || busy) return;
		const key = token.current?.value.trim();
		if (
			action === "connectVieNeu" &&
			((view.vieNeuBalance === undefined && !key) ||
				(key && !/^vn_[!-~]{12,253}$/.test(key)))
		) {
			say("Nhập khóa API VieNeu bắt đầu bằng vn_.");
			return;
		}
		if (
			action === "removeVieNeu" &&
			!confirm("Gỡ khóa VieNeu? Các lượt mới sẽ dùng hạn mức miễn phí chung.")
		)
			return;
		if (action === "connect" && !key && !view.saved) {
			say("Nhập khóa API ElevenLabs trước khi kết nối.");
			return;
		}
		if (action === "connect" && key && !/^[!-~]{16,256}$/.test(key)) {
			say("Kiểm tra lại định dạng khóa API.");
			return;
		}
		if (
			action === "remove" &&
			!confirm("Ngắt ElevenLabs cho workspace? Các bản thu đã lưu vẫn còn.")
		)
			return;
		const sample = action === "preview" && vie;
		if (
			action === "preview" &&
			!vie &&
			!confirm("Gửi câu mẫu tới ElevenLabs? Lượt này dùng hạn mức miễn phí.")
		)
			return;
		lock(true);
		say("");
		play("");
		const selection = vie
			? { voiceId: chosen, model: "vieneu-v4" }
			: { voiceId: voice, model };
		const data =
			action === "preview"
				? {
						consent: true,
						runId: crypto.randomUUID(),
						selection: { ...selection, revision: view.revision },
					}
				: {
						action,
						revision: view.revision,
						...((action === "connect" || action === "connectVieNeu") && key
							? { key }
							: {}),
						...(action === "select" ? selection : {}),
					};
		if (token.current && !sample) token.current.value = "";
		try {
			const raw = sample
				? await request(
						apiBase,
						path + "/vieneu/" + chosen + "/sample",
						{},
						30000,
					)
				: await request(
						apiBase,
						path + (action === "preview" ? "/preview" : ""),
						{
							method: "POST",
							headers: {
								"Content-Type": "application/json",
								"X-NextSocial": "1",
							},
							body: JSON.stringify(data),
						},
						80000,
					);
			if (action === "preview") {
				const { data } = BoardVoice.parse(raw);
				play(wav([data], atob(data).length));
				say(
					sample
						? "Đang dùng bản thu mẫu có sẵn của VieNeu."
						: "Đã tạo bản nghe thử.",
				);
			} else {
				const updated = SpeechSettings.parse(raw);
				if (action === "connectVieNeu" || action === "removeVieNeu") {
					set(updated);
					say(
						action === "connectVieNeu"
							? "Đã xác minh và lưu khóa VieNeu."
							: "Đã gỡ khóa VieNeu.",
					);
					return;
				}
				show(updated);
				say(
					action === "remove"
						? "Đã ngắt kết nối."
						: action === "connect"
							? "Đã xác minh gói Free và lưu kết nối."
							: "Đã lưu giọng cho workspace.",
				);
			}
		} catch (e) {
			if (sample) {
				say("Không tải được mẫu này. Thử giọng khác hoặc mở thư viện VieNeu.");
				return;
			}
			if (vie) {
				say(
					(
						{
							403: "Khóa VieNeu không hợp lệ hoặc thiếu quyền. Kiểm tra khóa và quyền quản trị.",
							409: "Lựa chọn đã thay đổi hoặc đang có lượt khác. Tải lại để kiểm tra.",
							422: "Giọng không khả dụng hoặc âm thanh không hợp lệ. Hãy chọn giọng khác.",
							429: "VieNeu đang giới hạn yêu cầu. Thử lại sau.",
						} as Record<number, string>
					)[errorStatus(e)] ?? "Chưa kết nối được VieNeu. Hãy thử lại sau.",
				);
				return;
			}
			say(
				(
					{
						402: "ElevenLabs yêu cầu gói trả phí cho lựa chọn này. Chọn giọng có sẵn như Bella hoặc Roger rồi nghe thử lại. Không cần đổi khóa.",
						403: "Chỉ dùng gói Free đã tắt chi vượt mức. Kiểm tra quyền quản trị và gói ElevenLabs.",
						409: "Cấu hình đã thay đổi hoặc đang có lượt khác. Tải lại để kiểm tra.",
						422: "Kiểm tra khóa, quyền đọc gói, danh sách giọng và tạo tiếng nói.",
						429: "Đã hết hạn mức hoặc tạm thời bị giới hạn.",
					} as Record<number, string>
				)[errorStatus(e)] ??
					"Không kết nối được ElevenLabs. Kiểm tra kho khóa và thử lại.",
			);
		} finally {
			lock(false);
		}
	}
	const dirty = vie
		? chosen !== view?.vieNeu?.id
		: !!view?.vieNeu || voice !== view?.voiceId || model !== view?.model;
	function switchSource(next: boolean) {
		if (next === vie) return;
		if (token.current) token.current.value = "";
		offer(next);
		play("");
		say("");
		pick(undefined);
	}
	return (
		<section className="panel speech-config">
			<h2>Giọng đọc</h2>
			{view && (
				<p>
					Mặc định ·{" "}
					{view.vieNeu
						? "VieNeu · " + view.vieNeu.name
						: view.saved
							? "ElevenLabs · " +
								(view.voices.find((v) => v.id === view.voiceId)?.name ?? "")
							: "Chưa chọn giọng"}
				</p>
			)}
			{view && (
				<fieldset disabled={busy}>
					<fieldset
						aria-label="Nhà cung cấp giọng đọc"
						className="voice-switch"
					>
						<button
							type="button"
							aria-pressed={!vie}
							onClick={() => switchSource(false)}
						>
							ElevenLabs
						</button>
						<button
							type="button"
							aria-pressed={vie}
							onClick={() => switchSource(true)}
						>
							VieNeu
						</button>
					</fieldset>
					{vie ? (
						<>
							<details open={view.vieNeuBalance === undefined}>
								<summary>
									{view.vieNeuBalance === undefined
										? "Kết nối API VieNeu"
										: "Đã kết nối VieNeu · " +
											view.vieNeuBalance.toLocaleString("vi-VN") +
											" token khi kiểm tra"}
								</summary>
								<label>
									Khóa API VieNeu
									<input
										type="password"
										autoComplete="new-password"
										ref={token}
										placeholder={
											view.vieNeuBalance === undefined
												? "vn_…"
												: "Để trống để kiểm tra lại hoặc nhập khóa mới"
										}
									/>
								</label>
								<div className="voice-actions">
									<button type="button" onClick={() => act("connectVieNeu")}>
										{view.vieNeuBalance === undefined
											? "Kết nối VieNeu"
											: "Kiểm tra số dư"}
									</button>
									{view.vieNeuBalance !== undefined && (
										<button
											type="button"
											className="secondary"
											onClick={() => act("removeVieNeu")}
										>
											Gỡ khóa VieNeu
										</button>
									)}
									<a
										href="https://www.vieneu.io/#/developer"
										target="_blank"
										rel="noreferrer"
									>
										Lấy khóa API ↗
									</a>
								</div>
							</details>
							<small>
								Nghe mẫu miễn phí.{" "}
								{view.vieNeuBalance === undefined
									? "Chưa nhập khóa thì Studio dùng hạn mức chung."
									: "Studio chỉ dùng token khi bạn xác nhận. Lưu giọng để đặt làm mặc định."}
							</small>
							{catalog.failed ? (
								<button
									type="button"
									className="secondary"
									onClick={catalog.retry}
								>
									Tải lại danh sách giọng VieNeu
								</button>
							) : !catalog.voices.length ? (
								<small>Đang tải giọng VieNeu…</small>
							) : (
								<VieNeuPicker
									voices={catalog.voices}
									voice={chosen}
									select={(id) => {
										pick(id);
										play("");
										say("");
									}}
								/>
							)}
						</>
					) : (
						<>
							<small>
								{view.ready
									? "Đã kết nối · Gói Free"
									: view.saved
										? "Đang khóa"
										: "Chưa kết nối"}
							</small>
							<details open={!view.saved}>
								<summary>
									{view.saved
										? "Quản lý kết nối ElevenLabs"
										: "Kết nối bằng khóa API"}
								</summary>
								<label>
									Khóa API ElevenLabs
									<input
										type="password"
										ref={token}
										autoComplete="new-password"
										placeholder={
											view.saved
												? "Đã mã hóa · Để trống để kiểm tra lại"
												: "Dán khóa API"
										}
									/>
								</label>
								<small>
									Cấp quyền đọc thông tin gói, đọc danh sách giọng và Text to
									Speech. Khóa được mã hóa tại máy chủ.
								</small>
								<div className="row">
									<button type="button" onClick={() => act("connect")}>
										{view.saved ? "Kiểm tra kết nối" : "Kết nối ElevenLabs"}
									</button>
									{view.saved && (
										<button
											type="button"
											className="secondary"
											onClick={() => act("remove")}
										>
											Ngắt kết nối
										</button>
									)}
								</div>
							</details>
							{view.saved && (
								<>
									<small>
										Còn {view.remaining?.toLocaleString("vi-VN")} credit tại lần
										kiểm tra gần nhất.
									</small>
									<div className="provider-grid">
										<label>
											Giọng mặc định
											<select
												value={voice}
												onChange={(e) => {
													select(e.target.value);
													say("");
													play("");
												}}
											>
												{view.voices.map((v) => (
													<option key={v.id} value={v.id}>
														{v.name}
														{v.kind === "premade"
															? " · Có sẵn"
															: v.kind === "professional"
																? " · Chuyên nghiệp"
																: ""}
													</option>
												))}
											</select>
										</label>
										<label>
											Model giọng đọc
											<select
												value={model}
												onChange={(e) => {
													choose(e.target.value);
													say("");
													play("");
												}}
											>
												<option value="eleven_flash_v2_5">
													Flash v2.5 · Nhanh
												</option>
												<option value="eleven_v3">Eleven v3 · Biểu cảm</option>
											</select>
										</label>
									</div>
									{!view.voices.some((v) => v.kind) && (
										<small>
											Nhấn Kiểm tra kết nối để cập nhật phân loại giọng.
										</small>
									)}
									{view.voices.find((v) => v.id === voice)?.kind ===
										"professional" && (
										<small>
											Giọng chuyên nghiệp có thể yêu cầu trả phí. Hãy thử một
											giọng có sẵn trước.
										</small>
									)}
								</>
							)}
						</>
					)}
					{(vie ? !!chosen && !catalog.failed : view.saved) && (
						<>
							{dirty && !vie && (
								<small>
									Nghe thử lựa chọn này trước khi lưu. Giọng mặc định vẫn giữ
									nguyên.
								</small>
							)}
							{!vie && <p>“{speechSample}”</p>}
							<div className="voice-actions">
								<button
									className="secondary"
									type="button"
									disabled={vie ? !chosen : !view.ready || !voice}
									onClick={() => act("preview")}
								>
									Nghe thử tiếng Việt
								</button>
								<button
									type="button"
									disabled={!dirty || (vie && !chosen)}
									onClick={() => act("select")}
								>
									Lưu giọng đọc
								</button>
							</div>
							{url && (
								<audio
									ref={player}
									src={url}
									controls
									aria-label={vie ? "Bản thu mẫu VieNeu" : speechSample}
								>
									<track kind="captions" />
								</audio>
							)}
						</>
					)}
				</fieldset>
			)}
			{vie && note.includes("thư viện VieNeu") && chosen && (
				<a
					target="_blank"
					rel="noreferrer"
					href={"https://www.vieneu.io/giong-doc/" + chosen}
				>
					Nghe trên VieNeu ↗
				</a>
			)}
			<p role="status">{busy ? "Đang xử lý…" : note}</p>
		</section>
	);
}
