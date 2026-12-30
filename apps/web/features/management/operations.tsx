import {
	type AccessChange,
	AccessResult,
	FacebookFlowReceipt,
	FacebookFlowStart,
	OperationsView,
	type PlannerView,
	TeamRole,
} from "@ns/contracts";
import Link from "next/link";
import { useEffect, useState } from "react";
import { errorStatus, request } from "../../lib/api";
import { message, platformLabel } from "../catalog/catalog-model";
import { PageConnections } from "./facebook-pages";
import { LinkControls, ProfileBadge } from "./link-profile";

function Admin({ apiBase, base }: { apiBase: string; base: string }) {
	const path = `${base}/planner/operations`;
	const [data, setData] = useState<OperationsView>();
	const [error, setError] = useState("");
	const [notice, setNotice] = useState("");
	const [busy, setBusy] = useState(false);
	const [selected, select] = useState("");
	const [query, search] = useState("");
	const [code, setCode] = useState("");
	const [pages, setPages] = useState<string[]>([]);
	const cursor = pages.at(-1);
	const [reset, resetLists] = useState(0);
	const [version, reload] = useState(0);
	useEffect(() => {
		const controller = new AbortController();
		setBusy(true);
		setError("");
		request(
			apiBase,
			cursor ? `${path}?cursor=${encodeURIComponent(cursor)}` : path,
			{
				signal: controller.signal,
				cache: version ? "reload" : "no-store",
			},
		)
			.then((r) => {
				if (!controller.signal.aborted) setData(OperationsView.parse(r));
			})
			.catch((e) => {
				if (!controller.signal.aborted) {
					setData(undefined);
					setError(message(e));
				}
			})
			.finally(() => {
				if (!controller.signal.aborted) setBusy(false);
			});
		return () => controller.abort();
	}, [apiBase, path, version, cursor]);
	async function checkFacebook() {
		setBusy(true);
		setError("");
		setNotice("");
		try {
			const { state } = FacebookFlowStart.parse(
				await request(apiBase, `${base}/oauth/facebook/start`, {
					method: "POST",
					headers: { "X-NextSocial": "1" },
				}),
			);
			const receipt = FacebookFlowReceipt.parse(
				await request(
					apiBase,
					`oauth/facebook/callback?state=${state}&error=access_denied`,
				),
			);
			if (receipt.status !== "DENIED") throw new Error();
			setNotice("Callback Facebook đã nhận từ chối và đóng yêu cầu.");
		} catch (e) {
			setError(message(e));
		} finally {
			setBusy(false);
		}
	}
	async function change(command: AccessChange) {
		setBusy(true);
		setNotice("");
		setError("");
		try {
			setCode("");
			const result = AccessResult.parse(
				await request(apiBase, path, {
					method: "POST",
					headers: { "Content-Type": "application/json", "X-NextSocial": "1" },
					body: JSON.stringify(command),
				}),
			);
			setCode(result.code ?? "");
			setPages([]);
			setNotice(
				{
					grant: "Đã cấp quyền kênh.",
					revoke: "Đã thu hồi quyền kênh.",
					invite: "Đã tạo lời mời.",
					role: "Đã cập nhật vai trò.",
					cancel: "Đã hủy lời mời.",
				}[command.action],
			);
			reload((v) => v + 1);
		} catch (e) {
			if ([401, 403].includes(errorStatus(e))) setData(undefined);
			setError(
				errorStatus(e) === 409
					? "Lời mời hoặc thành viên đã tồn tại, hoặc dữ liệu đã thay đổi. Hãy làm mới quản trị."
					: message(e),
			);
			setBusy(false);
		}
	}
	const member =
		data?.members.find((m) => m.id === selected) ?? data?.members[0];
	const names = new Map(data?.channels.map((c) => [c.id, c.name]));
	const log = data?.events
		.map((e) => {
			const [user, channel] = e.resourceId.split("/");
			const target = e.action.startsWith("access.")
				? `${data.members.find((m) => m.id === user)?.email ?? user} · ${names.get(channel) ?? channel}`
				: (names.get(e.resourceId) ?? e.resourceId);
			return { ...e, target };
		})
		.filter((e) =>
			[e.action, e.actor, e.target]
				.join(" ")
				.toLocaleLowerCase("vi")
				.includes(query.trim().toLocaleLowerCase("vi")),
		);
	return (
		<>
			<div className="row">
				<h2>Quản trị workspace</h2>
				<button
					type="button"
					className="secondary"
					disabled={busy}
					onClick={() => {
						setPages([]);
						reload((v) => v + 1);
					}}
				>
					Làm mới quản trị
				</button>
			</div>
			{error && <p role="alert">{error}</p>}
			{notice && <p role="status">{notice}</p>}
			{busy && <p role="status">Đang cập nhật…</p>}
			{data && member && (
				<>
					<section className="panel">
						<h3>Mời thành viên</h3>
						<form
							className="tools"
							onSubmit={(e) => {
								e.preventDefault();
								const f = new FormData(e.currentTarget);
								change({
									action: "invite",
									email: String(f.get("email")).trim(),
									role: TeamRole.parse(f.get("role")),
								});
							}}
						>
							<input
								type="email"
								name="email"
								placeholder="Email người nhận"
								aria-label="Email người nhận"
								required
								maxLength={254}
							/>
							<select
								name="role"
								aria-label="Vai trò mời"
								defaultValue="ANALYST"
							>
								{TeamRole.options.map((r) => (
									<option key={r}>{r}</option>
								))}
							</select>
							<button type="submit" disabled={busy}>
								Tạo mã mời
							</button>
						</form>
						{code && (
							<div>
								<p>
									Sao chép mã và chuyển riêng cho người nhận. Mã chỉ hiển thị
									lần này, dùng một lần trong 24 giờ tại trang đăng nhập. Hệ
									thống không gửi email.
								</p>
								<input
									aria-label="Mã vừa tạo"
									value={code}
									readOnly
									onFocus={(e) => e.target.select()}
								/>
								<button type="button" onClick={() => setCode("")}>
									Ẩn mã
								</button>
							</div>
						)}
						{data.invitations.map((i) => (
							<div className="row" key={i.id}>
								<span style={{ overflowWrap: "anywhere" }}>
									{i.email} · {i.role} · Hết hạn{" "}
									{new Date(i.expiresAt).toLocaleString("vi-VN", {
										timeZone: "Asia/Ho_Chi_Minh",
									})}{" "}
									GMT+7
								</span>
								<button
									className="secondary"
									type="button"
									disabled={busy}
									onClick={() => change({ action: "cancel", id: i.id })}
								>
									Hủy lời mời
								</button>
							</div>
						))}
						<h3>Thành viên và quyền kênh</h3>
						<select
							aria-label="Thành viên"
							disabled={busy}
							value={member.id}
							onChange={(e) => {
								select(e.target.value);
								setNotice("");
							}}
						>
							{data.members.map((m) => (
								<option value={m.id} key={m.id}>
									{m.email} · {m.role}
								</option>
							))}
						</select>
						{["OWNER", "ADMIN"].includes(member.role) ? (
							<p>Vai trò quản trị có quyền trên mọi kênh.</p>
						) : (
							<>
								<p>
									Quyền thao tác trên từng kênh phụ thuộc vai trò {member.role}.
								</p>
								<form
									className="tools"
									key={member.id + member.role}
									onSubmit={(e) => {
										e.preventDefault();
										change({
											action: "role",
											membershipId: member.id,
											previous: TeamRole.parse(member.role),
											role: TeamRole.parse(
												new FormData(e.currentTarget).get("role"),
											),
										});
									}}
								>
									<select
										name="role"
										aria-label="Vai trò thành viên"
										defaultValue={member.role}
									>
										{TeamRole.options.map((r) => (
											<option key={r}>{r}</option>
										))}
									</select>
									<button type="submit" disabled={busy}>
										Lưu vai trò
									</button>
								</form>
								{!data.channels.length && <p>Chưa có kênh.</p>}
								{data.channels.map((c) => {
									const granted = member.channelIds.includes(c.id);
									return (
										<div className="row" key={c.id}>
											<span>
												{platformLabel[c.platform]} · {c.name}
											</span>
											<button
												disabled={busy}
												type="button"
												className={granted ? "secondary" : "primary"}
												onClick={() =>
													change({
														action: granted ? "revoke" : "grant",
														membershipId: member.id,
														channelId: c.id,
													})
												}
											>
												{granted ? "Thu hồi" : "Cấp quyền"}
											</button>
										</div>
									);
								})}
							</>
						)}
					</section>
					<section className="panel">
						{(["facebook", "youtube", "tiktok"] as const).map((provider) => (
							<div key={provider}>
								<PageConnections
									onLinked={() => reload((v) => v + 1)}
									key={`${provider}-${reset}`}
									provider={provider}
									base={base}
									apiBase={apiBase}
								/>
								{data.channels.map((c) =>
									c.platform === provider && c.profile ? (
										<LinkControls
											key={c.id}
											name={c.name}
											profile={c.profile}
											id={c.id}
											apiBase={apiBase}
											base={base}
											onChange={() => {
												reload((v) => v + 1);
												resetLists((v) => v + 1);
											}}
										/>
									) : null,
								)}
							</div>
						))}
						<h3>Chuẩn bị OAuth</h3>
						<p>
							Phần này chỉ kiểm tra cấu hình ứng dụng và địa chỉ chuyển hướng.
							Xem liên kết đã lưu ở từng nền tảng phía trên.
						</p>
						{data.oauth.map((p) => (
							<details className="delivery" key={p.provider}>
								<summary>{platformLabel[p.provider]} OAuth</summary>
								<ul>
									<li>
										{p.provider === "tiktok" ? "Client Key" : "Client ID"} ·{" "}
										{p.clientIdConfigured ? "Đã cấu hình" : "Chưa cấu hình"}
									</li>
									<li>
										Client Secret ·{" "}
										{p.clientSecretConfigured ? "Đã cấu hình" : "Chưa cấu hình"}
									</li>
									<li>
										Callback ·{" "}
										{p.redirect === "VALID"
											? "Đúng định dạng"
											: p.redirect === "INVALID"
												? "Sai định dạng"
												: "Chưa cấu hình"}
									</li>
								</ul>
								{p.provider === "facebook" && (
									<button type="button" disabled={busy} onClick={checkFacebook}>
										Kiểm tra callback local
									</button>
								)}
								<p>Quyền dự kiến</p>
								<ul>
									{p.scopes.map((s) => (
										<li key={s} style={{ overflowWrap: "anywhere" }}>
											{s}
										</li>
									))}
								</ul>
							</details>
						))}
						<h3>Cấu hình kết nối local</h3>
						<p>
							Quyền mô phỏng chỉ dùng để kiểm tra cấu hình. Đăng thật đang tắt.
						</p>
						{(["facebook", "tiktok", "youtube"] as const).map((p) => {
							const channels = data.channels.filter((c) => c.platform === p);
							return (
								<details key={p} className="delivery">
									<summary>
										{platformLabel[p]} · {channels.length} kênh
									</summary>
									{!channels.length && <p>Chưa có kênh.</p>}
									{channels.map((c) => (
										<p key={c.id}>
											{c.name} ·{" "}
											{c.profile ? (
												<>
													<ProfileBadge profile={c.profile} local={c.name} />
													{c.status === "PAUSED" && " · Kênh tạm dừng"}
												</>
											) : c.status === "PAUSED" ? (
												"Kênh tạm dừng"
											) : !c.connection ? (
												"Chưa gắn kết nối"
											) : c.connection !== "CONNECTED" ? (
												`Trạng thái ${c.connection}`
											) : c.missing.length ? (
												`Thiếu quyền ${c.missing.join(", ")}`
											) : (
												"Đủ quyền mô phỏng"
											)}
										</p>
									))}
								</details>
							);
						})}
						<Link href={`/${base}/catalog`}>
							Quản lý kết nối trong Danh mục →
						</Link>
					</section>
					<section className="panel" aria-label="Nhật ký hoạt động">
						<h3>Nhật ký hoạt động · Trang {pages.length + 1}</h3>
						<div className="tools">
							<button
								type="button"
								disabled={busy || !pages.length}
								onClick={() => setPages((p) => p.slice(0, -1))}
							>
								Trang trước
							</button>
							<button
								type="button"
								disabled={busy || !data.nextCursor}
								onClick={() => {
									if (data.nextCursor) setPages([...pages, data.nextCursor]);
								}}
							>
								Trang sau
							</button>
						</div>
						<p>Tìm trong tối đa 100 sự kiện của trang này.</p>
						<input
							type="search"
							aria-label="Tìm nhật ký"
							placeholder="Email, hành động hoặc đối tượng"
							value={query}
							onChange={(e) => search(e.target.value)}
						/>
						{!log?.length && <p>Không có sự kiện phù hợp.</p>}
						{log?.map((e) => (
							<p key={e.id} style={{ overflowWrap: "anywhere" }}>
								<strong>{e.action}</strong> ·{" "}
								{new Date(e.at).toLocaleString("vi-VN", {
									timeZone: "Asia/Ho_Chi_Minh",
								})}
								<br />
								{e.actor ?? "Thành viên cũ"} · {e.target}
							</p>
						))}
					</section>
				</>
			)}
		</>
	);
}
export function Operations({
	apiBase,
	base,
	view,
}: {
	apiBase: string;
	base: string;
	view: PlannerView;
}) {
	const issues = view.slots.filter(
		(s) =>
			!s.confirmedAt &&
			(s.issue || s.preparationError || s.status === "NEEDS_REVIEW"),
	);
	const names = new Map(view.channels.map((c) => [c.id, c.name]));
	return (
		<>
			<section className="panel">
				<h2 aria-live="polite">Cần xử lý · {issues.length} lượt</h2>
				{!issues.length && <p>Không có lỗi hoặc lịch cần duyệt lại.</p>}
				{issues.map((s) => (
					<p key={s.slotId}>
						<strong>
							{names.get(s.channelId)} · {s.title}
						</strong>{" "}
						·{" "}
						{s.status === "NEEDS_REVIEW"
							? "Cần duyệt lại"
							: s.preparationError === "CHECK_ACCESS"
								? "Kiểm tra quyền"
								: s.preparationError === "SCENE_LIMIT"
									? "Rút gọn nội dung"
									: s.preparationError
										? "Lỗi dựng video"
										: ""}{" "}
						{s.issue} {s.campaignPaused && "· Tạm dừng dựng tự động"}
					</p>
				))}
				<Link href={`/${base}/delivery`}>Mở Trung tâm đăng bài →</Link>
			</section>
			{["OWNER", "ADMIN"].includes(view.role) && (
				<Admin apiBase={apiBase} base={base} />
			)}
		</>
	);
}
