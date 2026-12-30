import { type LinkProfile, LinkResult } from "@ns/contracts";
import Image from "next/image";
import { useEffect, useState } from "react";
import { errorStatus, request } from "../../lib/api";

const labels = {
	SAVED: "Đã liên kết · Chưa kiểm tra",
	VERIFIED: "Đã xác minh hồ sơ",
	RECONNECT: "Cần kết nối lại",
	EXPIRED: "Đã hết hạn · Cần đồng bộ",
	DISABLED: "Đã lưu · Cấu hình đang tắt",
	ERROR: "Đồng bộ lỗi · Thử lại",
};
function date(value: string) {
	return new Date(value).toLocaleString("vi-VN", {
		dateStyle: "short",
		timeStyle: "short",
		timeZone: "Asia/Ho_Chi_Minh",
	});
}
export function ProfileBadge({
	profile,
	local,
}: {
	profile: LinkProfile;
	local: string;
}) {
	const [broken, hide] = useState("");
	const state =
		profile.state === "VERIFIED" &&
		profile.expiresAt &&
		Date.parse(profile.expiresAt) <= Date.now()
			? "EXPIRED"
			: profile.state;
	return (
		<span className="link-profile" data-health={state}>
			{profile.avatar && profile.avatar !== broken && (
				<Image
					unoptimized
					src={profile.avatar}
					alt=""
					width={36}
					height={36}
					referrerPolicy="no-referrer"
					onError={() => hide(profile.avatar ?? "")}
				/>
			)}
			<span>
				<strong>{labels[state]}</strong>
				{profile.name !== local && <small>{profile.name}</small>}
			</span>
		</span>
	);
}
export function LinkControls({
	apiBase,
	base,
	id,
	profile,
	name,
	onChange,
}: {
	apiBase: string;
	base: string;
	id: string;
	name: string;
	profile: LinkProfile;
	onChange: () => void;
}) {
	useEffect(() => {
		if (location.hash === `#link-${id}`)
			document.getElementById(`link-${id}`)?.scrollIntoView();
	}, [id]);
	const [confirm, setConfirm] = useState(false);
	const [pending, setPending] = useState(false);
	const [message, show] = useState("");
	async function submit(action: "sync" | "disconnect") {
		setPending(true);
		show("");
		try {
			const result = LinkResult.parse(
				await request(
					apiBase,
					`${base}/channel-links`,
					{
						method: "POST",
						headers: {
							"Content-Type": "application/json",
							"X-NextSocial": "1",
						},
						body: JSON.stringify({
							action,
							channelId: id,
							version: profile.version,
						}),
					},
					22000,
				),
			);
			if (result.profile)
				show(
					result.profile.state === "VERIFIED"
						? "Đã cập nhật hồ sơ."
						: labels[result.profile.state],
				);
			onChange();
		} catch (error) {
			show(
				errorStatus(error) === 409
					? "Liên kết đã thay đổi hoặc đang được xử lý. Hãy làm mới quản trị."
					: "Chưa cập nhật được. Hãy kiểm tra quyền và thử lại.",
			);
		} finally {
			setConfirm(false);
			setPending(false);
		}
	}
	return (
		<div className="oauth-actions" id={`link-${id}`}>
			<div className="row">
				<div>
					<b>{name}</b>
					<ProfileBadge profile={profile} local={name} />
				</div>
				<div className="row">
					<button
						type="button"
						disabled={pending || profile.state === "DISABLED"}
						onClick={() => submit("sync")}
					>
						Đồng bộ hồ sơ
					</button>
					<button
						type="button"
						className="secondary"
						disabled={pending}
						onClick={() => setConfirm(true)}
					>
						Ngắt liên kết
					</button>
				</div>
			</div>
			<small>
				{profile.checkedAt
					? `Lần kiểm tra gần nhất ${date(profile.checkedAt)}`
					: "Chưa kiểm tra hồ sơ"}
				{profile.expiresAt && ` · Token hết hạn ${date(profile.expiresAt)}`} ·
				GMT+7
			</small>
			{profile.state === "RECONNECT" && (
				<p>Hãy cấp quyền lại rồi chọn đúng kênh để cập nhật liên kết.</p>
			)}
			{confirm && (
				<fieldset aria-label="Xác nhận ngắt liên kết">
					<p>
						Ngắt {name} khỏi NextSocial? Thông tin xác thực sẽ bị xóa tại đây.
						Kênh, lịch và nội dung vẫn được giữ. Bạn có thể thu hồi quyền ứng
						dụng trên nền tảng.
					</p>
					<button
						type="button"
						disabled={pending}
						onClick={() => submit("disconnect")}
					>
						Xác nhận ngắt
					</button>{" "}
					<button
						type="button"
						disabled={pending}
						className="secondary"
						onClick={() => setConfirm(false)}
					>
						Hủy
					</button>
				</fieldset>
			)}
			<div role="status">{pending ? "Đang xử lý…" : message}</div>
		</div>
	);
}
