"use client";
import { CliSettings } from "./cli-settings";
import { ModelProbes } from "./model-probe";
import { ModelSettings } from "./model-settings";
import { SpeechPanel } from "./speech-settings";
import "./settings.css";
import {
	isImageModel,
	openAIStudio,
	type Provider,
	type ProviderAction,
	ProviderView,
} from "@ns/contracts";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { errorStatus, request } from "../../lib/api";

const names = {
	openai: "OpenAI · GPT",
	anthropic: "Anthropic · Claude",
	gemini: "Google · Gemini",
};
export function ProviderCenter({
	workspaceId,
	apiBase,
}: {
	workspaceId: string;
	apiBase: string;
}) {
	const path = `workspaces/${workspaceId}/studio-ai/providers`;
	const query = useSearchParams();
	const [tab, go] = useState(
		query.get("tab") === "cli"
			? "Tài khoản CLI"
			: query.get("tab") === "probe"
				? "Thử model"
				: query.get("tab") === "speech"
					? "Giọng đọc"
					: "Kết nối API",
	);
	const [view, set] = useState<ProviderView>();
	const [busy, wait] = useState(false);
	const [notice, say] = useState("");
	const [error, fail] = useState("");
	useEffect(() => {
		const ctrl = new AbortController();
		request(apiBase, path, { signal: ctrl.signal })
			.then((data) => set(ProviderView.parse(data)))
			.catch((e) => {
				if (!ctrl.signal.aborted)
					fail(
						errorStatus(e) === 403
							? "Chỉ Owner và Admin có thể quản lý khóa AI."
							: "Không tải được cấu hình AI.",
					);
			});
		return () => ctrl.abort();
	}, [apiBase, path]);
	async function update(
		row: ProviderView["providers"][number],
		action: ProviderAction["action"],
		key?: string,
	) {
		const { provider, revision } = row;
		if (busy) return;
		const confirmText =
			action === "check"
				? "Gửi khóa đến " +
					names[provider] +
					" để đọc danh sách model? Không gửi nội dung bài."
				: action === "remove"
					? "Gỡ khóa đã lưu khỏi workspace? Thao tác này không thu hồi khóa tại nhà cung cấp."
					: row.saved
						? "Thay khóa hiện tại và xóa kết quả kiểm tra cũ?"
						: "";
		if (confirmText && !window.confirm(confirmText)) return;
		wait(true);
		say("");
		fail("");
		try {
			const next = ProviderView.parse(
				await request(
					apiBase,
					path,
					{
						method: "POST",
						headers: {
							"Content-Type": "application/json",
							"X-NextSocial": "1",
						},
						body: JSON.stringify({ provider, action, revision, key }),
					},
					16000,
				),
			);
			set(next);
			say(
				names[provider] +
					" · " +
					(action === "save"
						? "Đã mã hóa và lưu khóa. Chưa gửi yêu cầu."
						: action === "check"
							? "Đã đọc danh sách model."
							: "Đã gỡ khóa."),
			);
		} catch (e) {
			fail(
				errorStatus(e) === 409
					? "Cấu hình đã thay đổi. Tải lại trang."
					: action === "check"
						? "Không xác minh được kết nối. Kiểm tra khóa, quyền và mạng."
						: "Thao tác chưa hoàn tất. Kiểm tra khóa và quyền quản trị.",
			);
			try {
				set(ProviderView.parse(await request(apiBase, path)));
			} catch {
				set(undefined);
			}
		} finally {
			wait(false);
		}
	}
	return (
		<>
			<div className="row">
				<h1>Cài đặt AI</h1>
				<Link href={`/workspaces/${workspaceId}/playground`}>
					Thử model trong AI Playground
				</Link>
				<Link href={`/workspaces/${workspaceId}/studio`}>Mở Video Studio</Link>
			</div>
			{error && <p role="alert">{error}</p>}
			{notice && <p role="status">{notice}</p>}
			{!view && !error && <p>Đang tải cấu hình…</p>}
			{view && (
				<>
					<div className="ai-sections">
						{[
							"Kết nối API",
							"Thử model",
							"Model theo tác vụ",
							"Giọng đọc",
							"Hạn mức",
							"Tài khoản CLI",
						].map((name) => (
							<button
								key={name}
								disabled={busy}
								type="button"
								aria-pressed={tab === name}
								className={tab === name ? "" : "secondary"}
								onClick={() => {
									go(name);
									say("");
									fail("");
								}}
							>
								{name}
							</button>
						))}
					</div>
					{tab === "Tài khoản CLI" && (
						<CliSettings key={workspaceId} workspaceId={workspaceId} />
					)}
					{tab === "Thử model" && (
						<ModelProbes
							view={view}
							path={path}
							apiBase={apiBase}
							busy={busy}
							wait={wait}
						/>
					)}
					{tab === "Giọng đọc" && (
						<SpeechPanel
							apiBase={apiBase}
							path={"workspaces/" + workspaceId + "/studio-ai/speech"}
						/>
					)}
					{tab === "Model theo tác vụ" && (
						<ModelSettings
							apiBase={apiBase}
							path={"workspaces/" + workspaceId + "/studio-ai/models"}
						/>
					)}
					{tab === "Hạn mức" && (
						<section className="panel">
							<div className="row">
								<h2>Trong giờ hiện tại</h2>
								<b>FREE_ONLY</b>
							</div>
							<div className="provider-grid">
								{[
									["Lượt AI", `${view.used} / ${view.limit}`],
									["Token được báo cáo", view.tokens.toLocaleString("vi-VN")],
									[
										"Phí Studio FREE_ONLY (không gồm thử GPT)",
										`${view.cost} USD`,
									],
								].map(([label, value]) => (
									<div key={label}>
										<small>{label}</small>
										<h2>{value}</h2>
									</div>
								))}
							</div>
							<small>
								Hạn mức chung của workspace đặt lại vào đầu mỗi giờ. Tải lại
								trang để cập nhật. Chi phí hiển thị không phải hóa đơn của nhà
								cung cấp.
							</small>
						</section>
					)}
					{tab === "Kết nối API" && (
						<>
							<h2>Kết nối API</h2>
							<p>
								Lưu khóa chỉ ghi bản mã vào máy chủ. Kiểm tra kết nối chỉ đọc
								danh sách model. Studio yêu cầu xác nhận trước mỗi lượt gửi nội
								dung ra ngoài.
							</p>
							{!view.vault && (
								<p role="alert">Máy chủ chưa cấu hình STUDIO_VAULT_KEY.</p>
							)}
							<div className="provider-grid">
								{view.providers.map((row) => (
									<section key={row.provider} className="panel">
										<h3>{names[row.provider as Provider]}</h3>
										<p>
											{!row.saved
												? "Chưa cấu hình"
												: row.checkedAt
													? "Đã kiểm tra · " +
														new Date(row.checkedAt).toLocaleString("vi-VN")
													: "Đã lưu · Chưa xác minh"}
										</p>
										{row.checkedAt && (
											<p>
												{Date.now() - Date.parse(row.checkedAt) > 86400000
													? "Đã qua 24 giờ. Bấm Kiểm tra kết nối để cập nhật, không cần nhập lại khóa."
													: row.available.length
														? row.available.length +
															" model đủ điều kiện FREE_ONLY"
														: "Đã kết nối. Chưa có model được xác nhận miễn phí cho khóa này."}
											</p>
										)}
										<form
											onSubmit={(e) => {
												e.preventDefault();
												const form = e.currentTarget;
												const key = String(
													new FormData(form).get("token") ?? "",
												).trim();
												form.reset();
												void update(row, "save", key);
											}}
										>
											<label>
												Khóa API {names[row.provider]}
												<input
													required
													name="token"
													type="password"
													autoComplete="new-password"
													minLength={16}
													maxLength={512}
													disabled={busy || !view.vault}
													placeholder={
														row.saved ? "Nhập khóa mới" : "Dán khóa API"
													}
												/>
											</label>
											<button type="submit" disabled={busy || !view.vault}>
												{row.saved ? "Thay khóa" : "Lưu khóa"}
											</button>
										</form>
										{row.saved && (
											<div className="row">
												<button
													className="secondary"
													type="button"
													disabled={busy || !view.vault}
													onClick={() => update(row, "check")}
												>
													Kiểm tra kết nối
												</button>
												<button
													className="secondary"
													type="button"
													disabled={busy}
													onClick={() => update(row, "remove")}
												>
													Gỡ khóa
												</button>
											</div>
										)}
										{row.checkedAt && (
											<button
												type="button"
												disabled={busy}
												className="secondary"
												onClick={() => go("Thử model")}
											>
												Thử model văn bản
											</button>
										)}
										{row.provider === "openai" && row.checkedAt && (
											<div>
												<strong>Phân công trong Video Studio</strong>
												{(
													[
														[openAIStudio.story, "Kịch bản và phân cảnh"],
														[
															openAIStudio.direction,
															"Mô tả ảnh và chuyển động",
														],
														[openAIStudio.short, "Ý tưởng và caption"],
													] as const
												).map(([id, label]) => (
													<p key={id}>
														{label} · {id.slice(7)}
														<br />
														<small>
															{!row.models.includes(id)
																? "Chưa tìm thấy trong tài khoản"
																: row.available.includes(id)
																	? "Đủ điều kiện FREE_ONLY"
																	: "Đã tìm thấy · Khóa theo FREE_ONLY"}
														</small>
													</p>
												))}
												<small>
													Studio chỉ gửi sau khi bạn xác nhận. Kết nối thành
													công không đồng nghĩa có hạn mức miễn phí.
												</small>
											</div>
										)}
										{row.checkedAt && (
											<details>
												<summary>
													{row.models.length} model tìm thấy · v{row.revision}
												</summary>
												{row.models.map((id) => (
													<p key={id}>
														{id} · {isImageModel(id) ? "Ảnh" : "Văn bản"} ·{" "}
														{row.available.includes(id)
															? "Đủ điều kiện FREE_ONLY"
															: !view.vault
																? "Thiếu khóa máy chủ"
																: Date.now() - Date.parse(row.checkedAt ?? "") >
																		86400000
																	? "Cần kiểm tra lại kết nối"
																	: "Chưa xác minh chi phí 0 USD"}
													</p>
												))}
											</details>
										)}
										<small>
											{row.available.length
												? `${row.available.length} model có thể chọn trong Studio.`
												: "Studio chỉ sử dụng model được xác nhận miễn phí."}
										</small>
									</section>
								))}
							</div>
						</>
					)}
				</>
			)}
		</>
	);
}
