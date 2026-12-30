import {
	type PlannerView,
	storyboard,
	VideoStatus,
	VideoTicket,
} from "@ns/contracts";
import { useEffect, useState } from "react";
import { request } from "../../lib/api";
export function VideoExport({
	apiBase,
	workspaceId,
	slot,
}: {
	apiBase: string;
	workspaceId: string;
	slot: PlannerView["slots"][number];
}) {
	const [id, setId] = useState("");
	const [failedScenes, setFailedScenes] = useState<number[]>([]);
	const [state, setState] = useState<
		"idle" | "waiting" | "rendering" | "ready" | "failed"
	>("idle");
	const scenes = storyboard(slot.text);
	const path = `workspaces/${encodeURIComponent(workspaceId)}/video-exports`;
	useEffect(() => {
		if (!id) return;
		const abort = new AbortController();
		let timer: ReturnType<typeof setTimeout>;
		async function poll() {
			try {
				const result = VideoStatus.parse(
					await request(apiBase, `${path}/${id}`, { signal: abort.signal }),
				);
				if (abort.signal.aborted) return;
				setFailedScenes(result.failedScenes ?? []);
				setState(result.state);
				if (["waiting", "rendering"].includes(result.state))
					timer = setTimeout(poll, 1500);
			} catch {
				if (!abort.signal.aborted) setState("failed");
			}
		}
		void poll();
		return () => {
			abort.abort();
			clearTimeout(timer);
		};
	}, [apiBase, path, id]);
	async function start() {
		setFailedScenes([]);
		setState("waiting");
		setId("");
		try {
			const { itemId, version, channelId, at } = slot;
			setId(
				VideoTicket.parse(
					await request(apiBase, path, {
						method: "POST",
						headers: {
							"Content-Type": "application/json",
							"X-NextSocial": "1",
						},
						body: JSON.stringify({ itemId, version, channelId, at }),
					}),
				).id,
			);
		} catch {
			setState("failed");
		}
	}
	const fileBase = `${apiBase}/api/v1/${path}/${id}/files`;
	return (
		<details>
			<summary>Xuất video và caption</summary>
			{slot.film ? (
				<p>Video dọc · 6 cảnh × 10 giây · Ảnh, giọng đọc và phụ đề</p>
			) : (
				<>
					<p>Video dọc · 4 giây mỗi cảnh · {scenes.length} cảnh</p>
					<ol>
						{scenes.map((s) => (
							<li key={s.startMs}>{s.text}</li>
						))}
					</ol>
				</>
			)}
			{!slot.film && scenes.length > 30 ? (
				<p>Rút gọn nội dung còn tối đa 30 cảnh rồi duyệt lại.</p>
			) : (
				<button
					type="button"
					disabled={state === "waiting" || state === "rendering"}
					onClick={start}
				>
					{state === "failed" ? "Thử xuất lại" : "Dựng video"}
				</button>
			)}
			{(state === "waiting" || state === "rendering") && (
				<p role="status">Đang chuẩn bị video…</p>
			)}
			{state === "failed" && (
				<p role="alert">
					{failedScenes.length
						? `Không dựng được cảnh ${failedScenes.join(", ")}. Thử xuất lại để dùng lại các cảnh đã xong. Nếu vẫn lỗi, kiểm tra ảnh và giọng trong Video Studio.`
						: "Xuất tệp thất bại. Kiểm tra quyền, kênh và phiên bản đã duyệt rồi thử lại."}
				</p>
			)}
			{state === "ready" && (
				<p>
					<a href={`${fileBase}/video`}>Tải MP4</a>
					{" · "}
					<a href={`${fileBase}/caption`}>Tải caption</a>
				</p>
			)}
		</details>
	);
}
