import {
	FacebookLink,
	FacebookPages,
	SocialAccount,
	SocialAccounts,
	SocialRedirect,
} from "@ns/contracts";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { request } from "../../lib/api";

const tiktokErrors = new Map([
	[
		"callback_error",
		"TikTok không trả về mã cấp quyền hợp lệ. Hãy mở lại Kết nối TikTok.",
	],
	[
		"oauth_client",
		"TikTok từ chối thông tin ứng dụng. Kiểm tra Client Key và Client Secret thuộc cùng Sandbox.",
	],
	[
		"oauth_grant",
		"TikTok từ chối mã cấp quyền. Hãy bắt đầu lại từ Kết nối TikTok và dùng mã mới.",
	],
	[
		"oauth_request",
		"TikTok từ chối yêu cầu đổi mã. Kiểm tra Redirect URI trong Login Kit → Web có khớp với địa chỉ hiện tại.",
	],
	[
		"oauth_scope",
		"TikTok chưa xác nhận đủ quyền. Kiểm tra user.info.basic trong Login Kit và cấp quyền lại.",
	],
	[
		"oauth_network",
		"Máy chủ NextSocial không kết nối được với API TikTok hoặc đã quá thời gian chờ.",
	],
	[
		"oauth_token",
		"Bước đổi mã TikTok chưa trả đủ thông tin xác thực. Hãy kết nối lại.",
	],
	[
		"oauth_profile",
		"Đã đổi mã thành công nhưng TikTok chưa trả đủ thông tin hồ sơ.",
	],
	[
		"oauth_profile_auth",
		"Đã đổi mã nhưng TikTok từ chối quyền đọc hồ sơ. Hãy cấp lại quyền user.info.basic.",
	],
	[
		"oauth_identity",
		"Mã tài khoản trong hồ sơ và phiên TikTok không khớp. Liên kết đã bị chặn.",
	],
	["oauth_limit", "TikTok đang giới hạn số yêu cầu. Hãy thử lại sau."],
	[
		"local_error",
		"NextSocial không thể chuẩn bị phiên chọn kênh. Kiểm tra quyền quản trị và dịch vụ local.",
	],
]);

export function PageConnections({
	provider = "facebook",
	onLinked,
	apiBase,
	base,
}: {
	onLinked: () => void;
	provider?: "facebook" | "youtube" | "tiktok";
	apiBase: string;
	base: string;
}) {
	const facebook = provider === "facebook";
	const name = { facebook: "Facebook", youtube: "YouTube", tiktok: "TikTok" }[
		provider
	];
	const path = facebook
		? `${base}/oauth/facebook`
		: `${base}/integrations/${provider}`;
	const listPath = `${path}/${facebook ? "pages" : "accounts"}`;
	const schema = facebook ? FacebookPages : SocialAccounts;
	const status = useSearchParams().get(provider);
	const [pages, setPages] = useState<FacebookPages>();
	const [error, setError] = useState("");
	const [busy, setBusy] = useState(false);
	const [linked, setLinked] = useState("");
	const heading = useRef<HTMLHeadingElement>(null);
	const [attempt, retry] = useState(0);
	const ready = !!pages || !!error;
	useEffect(() => {
		if (status && ready) {
			heading.current?.focus({ preventScroll: true });
			heading.current?.scrollIntoView({ block: "start" });
		}
	}, [status, ready]);
	useEffect(() => {
		const controller = new AbortController();
		request(apiBase, listPath, {
			cache: attempt ? "reload" : "no-store",
			signal: controller.signal,
		})
			.then((value) => {
				if (!controller.signal.aborted) setPages(schema.parse(value));
			})
			.catch(() => {
				if (!controller.signal.aborted)
					setError("Không tải được danh sách kênh.");
			});
		return () => controller.abort();
	}, [apiBase, listPath, schema, attempt]);
	async function submit(id?: string) {
		setError("");
		setLinked("");
		setBusy(true);
		try {
			const response = await request(
				apiBase,
				`${path}/${id ? "select" : "connect"}`,
				{
					method: "POST",
					headers: { "X-NextSocial": "1", "Content-Type": "application/json" },
					body: JSON.stringify(id ? { id, selection: pages?.selection } : {}),
				},
			);
			if (!id) {
				const target = new URL(
					(facebook ? FacebookLink : SocialRedirect).parse(response).url,
				);
				if (
					target.origin !==
					{
						facebook: "https://www.facebook.com",
						youtube: "https://accounts.google.com",
						tiktok: "https://www.tiktok.com",
					}[provider]
				)
					throw Error();
				window.location.assign(target.href);
				return;
			}
			const saved = SocialAccount.parse(response);
			setLinked(saved.name);
			onLinked();
			setPages(
				(current) =>
					current && {
						...current,
						available: [],
						selection: null,
						linked: [saved, ...current.linked.filter((p) => p.id !== saved.id)],
					},
			);
			const url = new URL(window.location.href);
			url.searchParams.delete(provider);
			window.history.replaceState(null, "", url);
			retry((n) => n + 1);
		} catch {
			setError(
				id
					? "Chưa xác nhận được liên kết. Hãy kiểm tra danh sách đã lưu trước khi thử lại."
					: "Không thể mở trang cấp quyền. Hãy thử lại.",
			);
			if (id) retry((n) => n + 1);
		} finally {
			setBusy(false);
		}
	}
	const title = facebook ? "Facebook Page" : name;
	const item = facebook ? "Page" : "kênh";
	const count = pages?.linked.length ?? 0;
	const pending = !!pages?.available.length;
	const warning =
		(provider === "tiktok" && status ? tiktokErrors.get(status) : undefined) ??
		(facebook && status === "no_pages"
			? "Facebook chưa trả về Page nào. Hãy kết nối lại bằng tài khoản quản lý Page và cho phép NextSocial xem danh sách Trang (pages_show_list)."
			: facebook && status === "missing_task"
				? "Facebook đã trả về Page nhưng chưa xác nhận quyền tạo nội dung. Hãy kiểm tra quyền truy cập Trang của tài khoản rồi kết nối lại."
				: facebook && status === "incomplete"
					? "Facebook chưa trả đủ thông tin hoặc thông tin xác thực của Page. Hãy kiểm tra quyền đã cấp cho ứng dụng và kết nối lại."
					: status === "failed"
						? `Không lấy được danh sách từ ${name}. Hãy kiểm tra quyền ứng dụng và kết nối lại.`
						: status === "denied"
							? `Đã hủy cấp quyền ${name}. Các liên kết đã lưu vẫn được giữ nguyên.`
							: status === "empty" ||
									(status === "select" && pages?.selection && !pending)
								? facebook
									? "Không tìm thấy Page có thể liên kết trong phiên trước. Hãy kết nối lại để kiểm tra."
									: "Không tìm thấy kênh đủ quyền. Hãy kiểm tra quyền và kết nối lại."
								: status === "select" && pages && !pending && !linked
									? "Phiên chọn đã kết thúc. Nếu chưa thấy kênh trong danh sách đã lưu, hãy kết nối lại."
									: "");
	return (
		<section className="panel connection" aria-label={title}>
			<div className="row">
				<h3 tabIndex={-1} ref={heading}>
					{title}
				</h3>
				{pages && (
					<strong className={count ? "saved" : ""}>
						{count
							? `Đã lưu liên kết · ${count} ${item}`
							: `Chưa liên kết ${item} nào`}
					</strong>
				)}
			</div>
			{!pages && !error && <p role="status">Đang kiểm tra liên kết…</p>}
			{error && (
				<div role="alert">
					{error}{" "}
					<button
						type="button"
						disabled={busy}
						onClick={() => {
							setError("");
							retry((n) => n + 1);
						}}
					>
						Tải lại danh sách
					</button>
				</div>
			)}
			{warning && (
				<p className="warning" role="status">
					{warning}
				</p>
			)}
			{linked && (
				<p className="saved" role="status">
					Đã lưu liên kết với {linked}.
				</p>
			)}
			{pending && (
				<div className="picker">
					<strong role="status">
						Đã cấp quyền {name}. Chọn {item} để hoàn tất.
					</strong>
					<p>Chọn một {item} trong vòng 10 phút kể từ khi cấp quyền.</p>
					{pages?.available.map((p) => (
						<div className="row" key={p.id}>
							<span>
								{p.name} · {p.id}
							</span>
							<button
								type="button"
								disabled={busy}
								onClick={() => submit(p.id)}
							>
								{pages.linked.some((l) => l.id === p.id)
									? "Cập nhật liên kết"
									: `Liên kết ${item}`}
							</button>
						</div>
					))}
				</div>
			)}
			{pages?.linked.map((p) => (
				<p key={p.id}>
					<b>{p.name}</b> · {p.id}
				</p>
			))}
			{!!count && (
				<p>
					NextSocial đã lưu thông tin liên kết. Quyền đăng bài chưa được kiểm
					tra.
				</p>
			)}
			{pages &&
				(pages.enabled ? (
					<button
						className={pending || count ? "secondary" : ""}
						type="button"
						disabled={busy}
						onClick={() => submit()}
					>
						{pending
							? `Cấp quyền lại trên ${name}`
							: count
								? `Liên kết thêm ${item}`
								: `Kết nối ${name}`}
					</button>
				) : (
					<p>Kết nối {name} đang tắt.</p>
				))}
		</section>
	);
}
