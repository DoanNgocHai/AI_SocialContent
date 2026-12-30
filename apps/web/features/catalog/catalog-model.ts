import {
	BrandPage,
	ChannelPage,
	ConnectionPage,
	GroupPage,
} from "@ns/contracts";
import { errorStatus } from "../../lib/api";
export const categories = {
	channels: { label: "Kênh", schema: ChannelPage },
	brands: { label: "Thương hiệu", schema: BrandPage },
	groups: { label: "Nhóm", schema: GroupPage },
	connections: { label: "Tài khoản mô phỏng", schema: ConnectionPage },
};
export type Resource = keyof typeof categories;
export type Row = ReturnType<
	(typeof categories)[Resource]["schema"]["parse"]
>["items"][number];
export type EditorState = { row?: Row; delete?: boolean };

export const statuses: Record<string, string> = {
	ACTIVE: "Hoạt động",
	PAUSED: "Tạm dừng",
	PENDING: "Chờ kết nối",
	CONNECTED: "Đã kết nối",
	EXPIRED: "Hết hạn",
	DISCONNECTED: "Đã ngắt",
};
export const platformLabel: Record<string, string> = {
	facebook: "Facebook",
	tiktok: "TikTok",
	youtube: "YouTube",
};

export function message(error: unknown) {
	switch (errorStatus(error)) {
		case 401:
			return "Phiên đăng nhập đã hết hạn.";
		case 403:
			return "Bạn không có quyền thực hiện thao tác này.";
		case 404:
			return "Không tìm thấy bản ghi trong workspace.";
		case 409:
			return "Bản ghi bị trùng hoặc đang được tài nguyên khác sử dụng.";
		case 422:
			return "Kiểm tra dữ liệu và các liên kết đã chọn.";
		default:
			return "Không kết nối được với API. Vui lòng thử lại.";
	}
}
