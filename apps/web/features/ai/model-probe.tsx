"use client";
import {
	type ModelProbe,
	ProbeResult,
	type ProviderView,
	probeableText,
	probeText,
} from "@ns/contracts";
import { useState } from "react";
import { errorStatus, request } from "../../lib/api";

const labels: Record<ProbeResult["status"], string> = {
	OK: "Thành công · Đã nhận văn bản",
	INVALID_KEY: "Khóa không hợp lệ hoặc đã hết hiệu lực.",
	DENIED: "Tài khoản không có quyền truy cập.",
	UNSUPPORTED: "Không tìm thấy model hoặc không hỗ trợ API này.",
	BILLING: "Kiểm tra số dư và thanh toán tại nhà cung cấp.",
	LIMIT: "Đã chạm hạn mức hoặc giới hạn tốc độ.",
	BUSY: "Workspace đang chạy một lượt thử.",
	UNAVAILABLE: "Dịch vụ tạm thời không khả dụng.",
	EMPTY: "Đã kết nối nhưng chưa nhận được văn bản trong giới hạn thử.",
	TIMEOUT: "Quá thời gian chờ. Yêu cầu có thể đã được tính phí.",
	REJECTED: "Yêu cầu bị từ chối. Model có thể không hỗ trợ cấu hình thử.",
};
export function ModelProbes({
	view,
	path,
	apiBase,
	busy,
	wait,
}: {
	view: ProviderView;
	path: string;
	apiBase: string;
	busy: boolean;
	wait: (value: boolean) => void;
}) {
	const [filter, search] = useState("");
	const [pending, start] = useState("");
	const [results, record] = useState<Record<string, string>>({});
	const rows = view.providers
		.flatMap((row) =>
			row.models.filter(probeableText).map((model) => {
				const free = row.available.includes(model);
				const paid =
					!free &&
					row.provider === "openai" &&
					view.paidProbeRevision === row.revision;
				const reason =
					!view.vault || !row.saved
						? "Chưa có khóa"
						: !row.checkedAt ||
								Date.now() - Date.parse(row.checkedAt) > 86400000
							? "Cần kiểm tra lại kết nối"
							: !free && !paid
								? "Chưa được phép thử"
								: "";
				return { model, paid, reason, revision: row.revision, free };
			}),
		)
		.sort(
			(a, b) =>
				Number(!!a.reason) - Number(!!b.reason) ||
				Number(b.model === "openai:gpt-5.4-mini") -
					Number(a.model === "openai:gpt-5.4-mini") ||
				a.model.localeCompare(b.model),
		);
	const visible = rows.filter((x) =>
		x.model.toLowerCase().includes(filter.trim().toLowerCase()),
	);
	async function run({ model, revision, paid, reason }: (typeof rows)[number]) {
		if (
			busy ||
			reason ||
			!window.confirm(
				"Gửi đúng một lượt đến " +
					model +
					"?\n" +
					probeText +
					"\nTối đa 128 token đầu ra. " +
					(paid
						? "OpenAI có thể tính phí theo giá của model, kể cả khi không nhận được văn bản."
						: "Sử dụng hạn mức FREE_ONLY."),
			)
		)
			return;
		wait(true);
		start(model);
		let message = "";
		try {
			const body: ModelProbe = {
				model,
				revision,
				runId: crypto.randomUUID(),
				consent: true,
				billing: paid ? "OPENAI_PAID_ONCE" : "FREE_ONLY",
			};
			const r = ProbeResult.parse(
				await request(
					apiBase,
					path + "/probe",
					{
						method: "POST",
						headers: {
							"Content-Type": "application/json",
							"X-NextSocial": "1",
						},
						body: JSON.stringify(body),
					},
					40000,
				),
			);
			message = [
				labels[r.status],
				r.http && "HTTP " + r.http,
				r.ms + " ms",
				r.tokens !== undefined && r.tokens + " token",
			]
				.filter(Boolean)
				.join(" · ");
		} catch (e) {
			message =
				errorStatus(e) === 409
					? "Cấu hình đã thay đổi hoặc hết hạn. Kiểm tra lại kết nối."
					: errorStatus(e) === 403
						? "Bạn chưa được phép thử model này."
						: "Chưa xác nhận được kết quả. Kiểm tra lịch sử sử dụng trước khi gửi lại.";
		} finally {
			wait(false);
			start("");
		}
		record((old) => ({
			...old,
			[model]: new Date().toLocaleTimeString("vi-VN") + " · " + message,
		}));
	}
	return (
		<section className="panel model-probes">
			<h2>Thử model văn bản</h2>
			<p>
				Mỗi lần gửi một câu mẫu <code>{probeText}</code> · Tối đa 128 token đầu
				ra.
			</p>
			<small>
				GPT có thể tính phí. Thử thành công chỉ xác nhận model trả được văn bản.
				Studio vẫn dùng FREE_ONLY. Kết quả giữ đến khi rời mục này.
			</small>
			<input
				type="search"
				aria-label="Tìm model"
				disabled={busy}
				placeholder="Tìm theo tên, ví dụ gpt-5.4 hoặc gemini"
				value={filter}
				onChange={(e) => search(e.target.value)}
			/>
			{!visible.length && (
				<p>
					{rows.length
						? "Không có model khớp."
						: "Mở Kết nối API và bấm Kiểm tra kết nối để tải danh sách model."}
				</p>
			)}
			{visible.map((row) => (
				<div className="probe-line" key={row.model}>
					<div>
						<strong>{row.model}</strong>
						<small>
							{row.reason ||
								(row.paid ? "Có thể tính phí · OpenAI" : "Hạn mức miễn phí")}
						</small>
					</div>
					<button
						type="button"
						className="secondary"
						disabled={!!row.reason || busy}
						aria-label={"Gửi thử " + row.model}
						onClick={() => run(row)}
					>
						{pending === row.model
							? "Đang gửi…"
							: row.paid
								? "Gửi thử có phí"
								: "Gửi thử"}
					</button>
					<output>
						{pending === row.model ? "Đang chờ phản hồi…" : results[row.model]}
					</output>
				</div>
			))}
		</section>
	);
}
