export type ApprovedOmni = {
	id: string;
	seconds: number[];
	total: number;
	confirmed: true;
};

const endpoint = "https://localhost:44410/api/v1/flow-local";
export type LocalScene = {
	id: string;
	kind: "image" | "video";
	slot: number;
	prompt: string;
	image: string;
	reference?: string;
	limit?: number;
	omni?: ApprovedOmni & { index: number };
	batch?: string;
	last?: boolean;
};
async function call(body: object, signal: AbortSignal, portrait = false) {
	return fetch(
		portrait ? "http://127.0.0.1:44413/api/v1/flow-local" : endpoint,
		{
			method: "POST",
			headers: { "Content-Type": "application/json", "X-NextSocial": "1" },
			credentials: "include",
			redirect: "error",
			cache: "no-store",
			body: JSON.stringify(body),
			signal,
		},
	);
}
export async function sheetRequest(
	plan: string,
	portrait: string,
	action: "approve" | "discard" | "pending" | "load" | "review",
	id?: string,
) {
	return call({ plan, portrait, action, id }, AbortSignal.timeout(12000), true);
}
export async function checkLocal() {
	return Boolean(await flowSession());
}
export async function flowSession() {
	if (location.origin !== "https://localhost:44409") return false;
	try {
		const res = await call({ check: true }, AbortSignal.timeout(3000));
		if (!res.ok || (await res.text()) !== "gflow-2") return false;
		return {
			omni: res.headers.get("X-Flow-Omni") === "360p-v1",
			videoBatch: res.headers.get("X-Flow-Video-Batch") === "1",
			batch: res.headers.get("X-Flow-Batch") === "1",
		};
	} catch {
		return false;
	}
}
export async function generateLocal(
	plan: string,
	job: LocalScene,
	signal: AbortSignal,
) {
	const video = job.kind === "video";
	const res = await call(
		{
			plan,
			batch: job.batch,
			last: job.last,
			id: job.id,
			kind: job.kind,
			slot: job.slot,
			prompt: job.prompt,
			image: video ? job.image : undefined,
			reference: video ? undefined : job.reference,
			sheet:
				job.reference && plan.endsWith("/studio-ai/portrait")
					? true
					: undefined,
			omni: job.omni,
			limit: job.limit ?? 0,
		},
		AbortSignal.any([signal, AbortSignal.timeout(video ? 555000 : 285000)]),
		job.kind === "image" &&
			plan.endsWith("/studio-ai/portrait") &&
			location.origin === "http://127.0.0.1:33006",
	);
	if (!res.ok) {
		const [code, estimate] = (await res.text()).split("|");
		const reset = Date.parse(estimate ?? "");
		const messages: Record<string, string> = {
			MODEL_QUOTA: video
				? "Flow đã hết hạn mức tạo video cho model này. Hãy kiểm tra lại trên Flow."
				: "Flow đã hết hạn mức tạo ảnh của model này dù giá là 0 credit. " +
					(reset > Date.now()
						? "Dự kiến đặt lại lúc " +
							new Date(reset).toLocaleString("vi-VN") +
							". "
						: "") +
					"Sau khi có hạn mức, chọn tạo ảnh còn thiếu.",
			RATE_LIMIT:
				"Flow đang giới hạn tốc độ. Đợi một lúc rồi tiếp tục phần còn thiếu.",
			FLOW_UI:
				"Không thao tác được trên giao diện Flow. Kiểm tra cửa sổ Flow và phiên bản gflow-cli.",
			PRICE: "Flow chưa xác nhận giá trong giới hạn. Đã dừng.",
			BALANCE:
				"Flow báo không đủ credit. Hãy kiểm tra số dư của tài khoản Flow.",
			PRICE_UNKNOWN:
				"Không đọc được giá ổn định trên Flow. Đã dừng trước khi gửi clip.",
			PRICE_CHANGED:
				"Giá Flow thay đổi sau khi đặt ảnh đầu. Đã dừng trước khi gửi clip.",
			PRICE_HIGH:
				"Flow báo " +
				(estimate ?? "?") +
				" credit, vượt trần " +
				job.limit +
				" credit của clip này. Đã dừng.",
			PRICE_CHECK:
				"Không xác minh được cài đặt Omni 360p trên Flow. Đã dừng trước khi gửi clip.",
			LOGIN: "Cần đăng nhập lại hồ sơ Google Flow.",
			BUSY: "Flow đang bận. Đóng cửa sổ Flow mở thủ công của hồ sơ ns-check hoặc đợi tác vụ đang chạy kết thúc.",
			UPLOAD_CONSENT:
				"Flow yêu cầu xác nhận quyền tải ảnh lên. Mở hồ sơ ns-check bằng scripts/open-flow.ps1, chọn tải ảnh và đọc điều khoản. Nếu đồng ý, hãy tự xác nhận rồi đóng cửa sổ Flow và tạo lại các clip còn thiếu.",
			DUPLICATE: "Cảnh đã gửi trước đó. Kiểm tra Flow trước khi tạo lại.",
			QUOTA: "Đã hết hạn mức hoặc bị giới hạn tốc độ trên Flow.",
			TIMEOUT:
				"Hết thời gian chờ. Kiểm tra tác vụ trên Flow trước khi thử lại.",
			FILE: "Tệp trả về không hợp lệ hoặc vượt 15 MB.",
		};
		throw Error(
			res.status === 403
				? "Kiểm tra phiên đăng nhập và quyền trên bài."
				: (messages[code ?? ""] ??
						"Không tạo được cảnh. Kiểm tra Flow trước khi thử lại."),
		);
	}
	const blob = await res.blob();
	if (!blob.size || blob.size > 15728640) throw Error("Tệp Flow không hợp lệ.");
	const magic = String.fromCharCode(
		...new Uint8Array(await blob.slice(0, 12).arrayBuffer()),
	);
	if (
		video
			? magic.slice(4, 8) !== "ftyp"
			: !magic.startsWith("\x89PNG\r\n\x1a\n")
	)
		throw Error("Sai định dạng tệp Flow.");
	return new File(
		[blob],
		"flow-canh-" + (job.slot + 1) + (video ? ".mp4" : ".png"),
		{ type: video ? "video/mp4" : "image/png" },
	);
}

export async function closeVideoBatch(plan: string, batch: string) {
	// An idle timeout also closes the session if Studio goes offline.
	await call({ plan, closeVideo: batch }, AbortSignal.timeout(8000)).catch(
		() => undefined,
	);
}

export async function registerCharacter(
	plan: string,
	name: string,
	image: string,
) {
	const res = await call(
		{
			plan,
			id: crypto.randomUUID(),
			slot: 0,
			kind: "character",
			prompt: name,
			image,
			confirmed: true,
			limit: 0,
		},
		AbortSignal.timeout(285000),
	);
	if (!res.ok || (await res.text()) !== "REGISTERED")
		throw Error(
			"Chưa xác nhận được. Kiểm tra dự án trong Flow trước khi thử lại.",
		);
}
