import {
	PlaygroundResponse,
	StudioCatalog,
	type StudioResult,
	studioModel,
} from "@ns/contracts";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { request } from "../../../lib/api";
import { generateLocal } from "../flow/flow-local";
import { photo } from "../media/studio-media";
import css from "./character-designer.module.css";
import { portraitPrompt, shortPrefix as prefix } from "./character-skill";

export type Design = { name: string; appearance: string; data?: string };
const errors = {
	WAITING_QUOTA: "Đã hết hạn mức tạo ảnh. Bạn vẫn có thể chọn mẫu trước.",
	BUSY: "Model đang bận. Hãy thử lại sau.",
	INVALID_OUTPUT: "Ảnh trả về không hợp lệ.",
	UNAVAILABLE: "Model chưa phản hồi.",
	NEEDS_CONFIGURATION: "Kiểm tra kết nối model ảnh trong Cài đặt AI.",
};
export function CharacterDesigner({
	apiBase,
	root,
	submit,
	apply,
	initial,
}: {
	apiBase: string;
	root: string;
	submit?: (cmd: object) => Promise<StudioResult>;
	apply: (design: Design) => void;
	initial?: Design;
}) {
	const [name, rename] = useState(initial?.name ?? "");
	const [appearance, describe] = useState(initial?.appearance ?? "");
	const [catalog, load] = useState<StudioCatalog | null>();
	const [samples, setSamples] = useState<(Design & { id: string })[]>([]);
	const [busy, wait] = useState(false);
	const [status, say] = useState("");
	const [local, enableFlow] = useState(false);
	useEffect(() => {
		enableFlow(location.origin === "http://127.0.0.1:33006");
	}, []);
	const pending = useRef(false);
	const model =
		catalog && (submit || catalog.canEdit)
			? studioModel(catalog, "image")
			: undefined;
	const valid = name.trim().length > 0 && appearance.trim().length >= 3;
	const prompt = prefix + appearance.trim();
	useEffect(() => {
		const ctrl = new AbortController();
		request(apiBase, root + "/models", { signal: ctrl.signal })
			.then((v) => load(StudioCatalog.parse(v)))
			.catch(() => {
				if (!ctrl.signal.aborted) load(null);
			});
		return () => ctrl.abort();
	}, [apiBase, root]);
	async function preview(file?: File, flow = false) {
		if (!valid || pending.current) return;
		const design = { name: name.trim(), appearance: appearance.trim() };
		if (
			file &&
			(!["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
				file.size > 8000000)
		) {
			say("Chọn ảnh JPG, PNG hoặc WebP tối đa 8 MB.");
			return;
		}
		const description = portraitPrompt(design.appearance);
		if (
			flow &&
			(!local ||
				!confirm(
					"Gửi mô tả dưới đây tới Google Flow để tạo 1 ảnh? Chỉ gửi khi Flow báo 0 credit. Không gửi ảnh hoặc chủ đề.\n\n" +
						description,
				))
		)
			return;
		if (
			!file &&
			!flow &&
			(!model ||
				prompt.length > 135 ||
				!confirm(
					"Tạo một ảnh với " +
						model +
						" theo chính sách FREE_ONLY? Chỉ gửi mô tả sau, không gửi ảnh hay chủ đề.\n\n" +
						prompt,
				))
		)
			return;
		pending.current = true;
		wait(true);
		say("");
		try {
			let source: Blob;
			if (file) source = file;
			else if (flow) {
				source = await generateLocal(
					root + "/portrait",
					{
						id: crypto.randomUUID(),
						kind: "image",
						slot: 0,
						prompt: description,
						image: "",
						limit: 0,
					},
					new AbortController().signal,
				);
			} else {
				const cmd = {
					task: "image",
					model,
					text: prompt,
					runId: crypto.randomUUID(),
					consent: true,
				};
				const result = submit
					? await submit(cmd)
					: PlaygroundResponse.parse(
							await request(
								apiBase,
								root + "/playground",
								{
									method: "POST",
									headers: {
										"Content-Type": "application/json",
										"X-NextSocial": "1",
									},
									body: JSON.stringify(cmd),
								},
								170000,
							),
						).output;
				if (result.task === "error") {
					say(errors[result.reason]);
					return;
				}
				if (result.task !== "image" || result.model !== model) throw Error();
				source = new Blob(
					[Uint8Array.from(atob(result.data), (c) => c.charCodeAt(0))],
					{ type: result.mime ?? "image/jpeg" },
				);
			}
			const data = await photo(source, 50, 1, 50, true);
			const id = crypto.randomUUID();
			setSamples((previous) =>
				[{ ...design, data, id }, ...previous].slice(0, 4),
			);
			say(
				"Chọn mẫu để áp dụng tên, mô tả và ảnh. Studio giữ tối đa 4 mẫu gần nhất trong cửa sổ này.",
			);
		} catch (err) {
			if (flow) {
				say(
					err instanceof TypeError
						? "Không kết nối được Flow. Kiểm tra scripts/start-tep-flow.ps1."
						: err instanceof Error
							? err.message
							: "Kiểm tra Flow trước khi thử lại.",
				);
				return;
			}
			say(
				file
					? "Không đọc được ảnh. Hãy chọn ảnh khác."
					: "Không tạo được ảnh. Kiểm tra kết nối và quyền dùng AI.",
			);
		} finally {
			pending.current = false;
			wait(false);
		}
	}
	return (
		<div className={css.panel}>
			<strong>Thiết kế nhân vật 2D</strong>
			<span>
				Nhân vật riêng dùng cho kịch bản và ảnh tham chiếu. Bộ chuyển động dựng
				sẵn chỉ dùng cho Tép.
			</span>
			<fieldset disabled={busy}>
				<label>
					Tên nhân vật mới
					<input
						maxLength={40}
						onKeyDown={(e) => {
							if (e.key === "Enter") e.preventDefault();
						}}
						value={name}
						placeholder="Ví dụ, Bông"
						onChange={(e) => rename(e.target.value)}
					/>
				</label>
				<label>
					Ngoại hình và trang phục
					<textarea
						value={appearance}
						rows={2}
						maxLength={140}
						placeholder="Thỏ trắng tai cụp, kính xanh, áo khoác vàng, túi hình cà rốt"
						onChange={(e) => describe(e.target.value)}
					/>
				</label>
				{local && (
					<button
						type="button"
						disabled={!valid}
						onClick={() => preview(undefined, true)}
					>
						Tạo 1 mẫu bằng Google Flow · 0 credit
					</button>
				)}
				{(!local || model) && (
					<>
						<span>
							{catalog === undefined
								? "Đang tìm model ảnh…"
								: model
									? model +
										" · Mô tả tối đa " +
										(135 - prefix.length) +
										" ký tự để tạo ảnh AI."
									: !submit && catalog && !catalog.canEdit
										? "Mở dự án để dùng model ảnh theo quyền của bạn."
										: "Chưa có model ảnh khả dụng. Bạn có thể tải ảnh hoặc dùng mô tả."}
						</span>
						<button
							type="button"
							disabled={!valid || !model || prompt.length > 135}
							onClick={() => preview()}
						>
							Tạo một mẫu bằng AI
						</button>
					</>
				)}
				<label>
					Tải ảnh nhân vật (tối đa 8 MB)
					<input
						type="file"
						disabled={!valid}
						accept="image/jpeg,image/png,image/webp"
						onChange={(e) => {
							const file = e.target.files?.[0];
							e.target.value = "";
							if (file) void preview(file);
						}}
					/>
				</label>
				<button
					type="button"
					className="secondary"
					disabled={!valid}
					onClick={() =>
						apply({ name: name.trim(), appearance: appearance.trim() })
					}
				>
					Dùng mô tả, không kèm ảnh
				</button>
				<span role="status">
					{busy
						? "Đang chuẩn bị mẫu… Giữ trang này mở."
						: status ||
							(!valid
								? "Nhập tên và ít nhất 3 ký tự mô tả để mở các lựa chọn."
								: "")}
				</span>
				<div className={css.samples}>
					{samples.map((d, i) => (
						<button
							type="button"
							className="secondary"
							key={d.id}
							onClick={() => {
								rename(d.name);
								describe(d.appearance);
								apply(d);
							}}
						>
							<Image
								unoptimized
								width={108}
								height={192}
								src={"data:image/jpeg;base64," + d.data}
								alt={d.appearance}
							/>
							Dùng mẫu {i + 1} · {d.name}
						</button>
					))}
				</div>
			</fieldset>
		</div>
	);
}
