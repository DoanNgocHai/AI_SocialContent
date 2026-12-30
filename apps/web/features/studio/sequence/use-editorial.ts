import {
	type EditorialStart,
	EditorialStatus,
	editorialQuotaMessages,
} from "@ns/contracts";
import { useEffect, useRef, useState } from "react";
import { request } from "../../../lib/api";

type Status = ReturnType<typeof EditorialStatus.parse>;
const labels = {
	QUEUED: "Đang chờ xử lý",
	RESEARCH: "Đang tìm và đọc nguồn",
	WRITING: "Đang viết kịch bản",
	REVIEWING: "Đang kiểm chứng và chấm câu mở",
	REVISING: "Đang sửa theo góp ý",
	PAUSED: "Đã tạm dừng",
	DRAFT: "Bản nháp đã sẵn sàng",
	INSUFFICIENT:
		"Lượt trước chưa lưu được kịch bản. Bạn có thể viết lại cùng chủ đề.",
	FAILED:
		"Lượt viết bị gián đoạn hoặc kết quả không hợp lệ. Bản đã lưu vẫn còn.",
	EXPIRED: "Kết quả tạm đã hết hạn.",
	SUCCEEDED: "Kịch bản đã sẵn sàng",
};
function post(body: unknown) {
	return {
		method: "POST",
		headers: { "Content-Type": "application/json", "X-NextSocial": "1" },
		body: JSON.stringify(body),
	};
}
export function useEditorial(apiBase: string, path: string, revision: number) {
	const url = `${path}/editorial`;
	const [status, setStatus] = useState<Status>();
	const [active, setActive] = useState<string>();

	const lifetime = useRef<{ url: string; ctrl: AbortController } | undefined>(
		undefined,
	);
	useEffect(() => {
		const ctrl = new AbortController();
		lifetime.current = { url, ctrl };
		return () => ctrl.abort();
	}, [url]);
	useEffect(() => {
		if (active) return;
		const ctrl = new AbortController();
		request(apiBase, url, { signal: ctrl.signal })
			.then((raw) => {
				if (!ctrl.signal.aborted) {
					const latest = EditorialStatus.parse(raw);
					setStatus(
						latest.revision !== undefined && latest.revision !== revision
							? { online: latest.online }
							: latest,
					);
				}
			})
			.catch(() => {
				if (!ctrl.signal.aborted) setStatus({ online: false });
			});
		return () => ctrl.abort();
	}, [apiBase, url, active, revision]);
	const state = status?.state;
	const reason = status?.reason;
	const details: Partial<Record<NonNullable<Status["reason"]>, string>> = {
		...editorialQuotaMessages,
		LIMIT:
			"Lượt trước đã dừng khi kiểm tra hạn mức. Nhấn Tiếp tục để kiểm tra lại từ bước đã lưu.",
		NO_SOURCE: "Chưa tìm được nguồn phù hợp. Thử lại hoặc thêm từ khóa.",
		TIMEOUT: "AI phản hồi quá lâu. Kiểm tra phiên CLI trước khi gửi lại.",
	};
	const detail = reason ? details[reason] : undefined;
	const message =
		detail ??
		(state
			? labels[state] + (status.round ? ` · vòng sửa ${status.round}` : "")
			: "");
	const pending =
		status?.runId &&
		state &&
		!["FAILED", "INSUFFICIENT", "EXPIRED"].includes(state)
			? status
			: undefined;
	async function write(input: EditorialStart, resume: boolean) {
		const runId = input.runId;
		const signal = lifetime.current?.ctrl.signal;
		setActive(runId);

		try {
			const poll = `${url}?runId=${runId}`;
			let current = EditorialStatus.parse(
				await request(apiBase, resume && state !== "PAUSED" ? poll : url, {
					...(resume && state !== "PAUSED" ? {} : post(input)),
					signal,
				}),
			);
			for (;;) {
				setStatus(current);
				if (current.state === "DRAFT" && current.draft) {
					return {
						output: current.draft.output,
						direction: current.draft.direction,
						draftReview: current.draft.review,
						sources: current.sources,
					};
				}
				if (current.state === "SUCCEEDED" && current.output) {
					return {
						output: current.output,
						sources: current.sources,
						direction: current.direction,
					};
				}
				if (
					!current.state ||
					[
						"FAILED",
						"EXPIRED",
						"INSUFFICIENT",
						"PAUSED",
						"DRAFT",
						"SUCCEEDED",
					].includes(current.state)
				)
					return;
				if (!current.online)
					throw Error(
						"Bộ điều phối đang ngoại tuyến. Bật lại rồi mở lượt đang chạy.",
					);
				await new Promise((resolve) => setTimeout(resolve, 3000));
				if (signal?.aborted) return;
				current = EditorialStatus.parse(
					await request(apiBase, poll, { signal }),
				);
			}
		} finally {
			setActive(undefined);
		}
	}
	async function pause() {
		if (active) await request(apiBase, `${url}/${active}/pause`, post({}));
	}
	return {
		online: status?.online,
		retryTopic: state === "INSUFFICIENT" ? status?.topic : undefined,
		pending,
		active,
		message,
		write,
		pause,
	};
}
