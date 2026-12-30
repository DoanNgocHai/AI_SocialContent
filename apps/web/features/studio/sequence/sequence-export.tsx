import { BoardRenderState, maxBoardMs, type SequenceShot } from "@ns/contracts";
import { useEffect, useState } from "react";
import { request } from "../../../lib/api";
export function assetUrl(apiBase: string, path: string) {
	return apiBase.replace(/\/$/, "") + "/api/v1/" + path;
}
export function SequenceExport({
	apiBase,
	path,
	shots,
	disabled,
}: {
	apiBase: string;
	path: string;
	shots: SequenceShot[];
	disabled: boolean;
}) {
	const [result, set] = useState<ReturnType<typeof BoardRenderState.parse>>();
	const [error, fail] = useState(false);
	const [retry, refresh] = useState(0);
	const [preview, showPreview] = useState(false);
	const [busy, lock] = useState(false);
	useEffect(() => {
		const ctrl = new AbortController();
		let timer: ReturnType<typeof setTimeout>;
		async function read() {
			try {
				const status = BoardRenderState.parse(
					await request(apiBase, path, { signal: ctrl.signal }),
				);
				if (ctrl.signal.aborted) return;
				set(status);
				if (status.state === "pending") timer = setTimeout(read, 2500);
			} catch {
				if (!ctrl.signal.aborted) fail(true);
			}
		}
		if (retry >= 0) void read();
		return () => {
			ctrl.abort();
			clearTimeout(timer);
		};
	}, [apiBase, path, retry]);
	const still = shots.filter((s) => !s.image?.clipDigest).length;
	const silent = shots.filter((s) => !s.voiceDigest).length;
	const ms = shots.reduce((n, s) => n + s.durationMs, 0);
	async function start() {
		if (
			!confirm(
				"Xuất MP4 dọc với " +
					(shots.length - still) +
					" clip, " +
					still +
					" ảnh tĩnh và " +
					silent +
					" shot không có giọng? Clip sẽ được cắt hoặc giữ khung cuối theo thời lượng shot. Chỉ xuất tệp, không đăng bài.",
			)
		)
			return;
		lock(true);
		try {
			set(
				BoardRenderState.parse(
					await request(apiBase, path, {
						method: "POST",
						headers: {
							"Content-Type": "application/json",
							"X-NextSocial": "1",
						},
						body: JSON.stringify({ confirm: true }),
					}),
				),
			);
			refresh((n) => n + 1);
		} catch {
			fail(true);
		} finally {
			lock(false);
		}
	}
	if (ms > maxBoardMs)
		return (
			<small>Bản xuất vượt 10 phút. Hãy chia thành các tập ngắn hơn.</small>
		);
	if (error)
		return (
			<>
				<small>
					Không kiểm tra được bản dựng. Nếu đã đổi phiên bản, hãy tải lại dự án.
				</small>
				<button
					type="button"
					onClick={() => {
						fail(false);
						refresh((n) => n + 1);
					}}
				>
					Kiểm tra lại
				</button>
			</>
		);
	if (result?.state === "ready")
		return (
			<>
				<button
					type="button"
					className="secondary"
					aria-expanded={preview}
					onClick={() => showPreview(!preview)}
				>
					{preview ? "Đóng xem trước" : "Xem trước MP4"}
				</button>
				<a href={assetUrl(apiBase, path + "/file")} download>
					Tải MP4 dọc
				</a>
				{preview && (
					<div style={{ flexBasis: "100%" }}>
						<video
							aria-label="Bản MP4 đã ghép"
							controls
							playsInline
							preload="metadata"
							crossOrigin="use-credentials"
							style={{
								maxWidth: "100%",
								maxHeight: "60vh",
								display: "block",
								margin: "auto",
							}}
							src={assetUrl(apiBase, path + "/file")}
						>
							<track
								kind="captions"
								srcLang="vi"
								label="Tiếng Việt"
								ref={(el) => {
									// Load optional captions without overlaying the burned words.
									if (el && el.track.mode === "disabled")
										el.track.mode = "hidden";
								}}
								src={
									"data:text/vtt;charset=utf-8," +
									encodeURIComponent(captions(shots))
								}
							/>
						</video>
					</div>
				)}
			</>
		);
	if (result?.state === "pending")
		return (
			<div role="status">
				Đang dựng · {result.progress}%
				<progress value={result.progress} max={100} />
			</div>
		);
	return (
		<>
			<button
				type="button"
				disabled={disabled || busy || !result}
				onClick={start}
			>
				{result?.state === "failed" ? "Dựng lại MP4" : "Xuất MP4"}
			</button>
			<small>
				{shots.length - still} clip · {still} ảnh tĩnh · {shots.length - silent}{" "}
				bản thu
			</small>
		</>
	);
}

function captions(shots: SequenceShot[]) {
	const stamp = (ms: number) => new Date(ms).toISOString().slice(11, 23);
	let at = 0;
	return (
		"WEBVTT\n\n" +
		shots
			.map((shot) => {
				const start = at;
				at += shot.durationMs;
				return (
					stamp(start) +
					" --> " +
					stamp(at) +
					"\n" +
					shot.narration.replace(/\s+/gu, " ").replace(/[<>{}]/gu, "") +
					"\n\n"
				);
			})
			.join("")
	);
}
