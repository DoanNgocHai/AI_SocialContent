import { BoardImage } from "@ns/contracts";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { request } from "../../../lib/api";
import { generateLocal, sheetRequest } from "../flow/flow-local";
import css from "./character-designer.module.css";
import { sheetPrompt as prompt } from "./character-skill";
import { verifiedBytes } from "./image-queue";
import { RigPanel } from "./rig-panel";

type Source = {
	stage?: import("./performance-panel").Stage;
	name: string;
	apiBase: string;
	root: string;
	path?: string;
	digest?: string;
	data?: string;
};
type Portrait = { hash: string; jpg: string };
export function CharacterSheet({
	stage,
	name,
	apiBase,
	root,
	path,
	digest,
	data,
}: Source) {
	const [available, enable] = useState(false);
	const [open, expand] = useState(false);
	const [portrait, setPortrait] = useState<Portrait>();
	const [saved, save] = useState<Blob>();
	const [draft, preview] = useState<{ image: Blob; id: string }>();
	const [url, setUrl] = useState("");
	const [status, say] = useState("");
	const [busy, lock] = useState(false);
	const active = useRef(false);
	const plan = root + "/portrait";
	const shown = draft?.image ?? saved;
	useEffect(() => {
		enable(location.origin === "http://127.0.0.1:33006");
	}, []);
	useEffect(() => {
		if (!shown) {
			setUrl("");
			return;
		}
		const next = URL.createObjectURL(shown);
		setUrl(next);
		return () => URL.revokeObjectURL(next);
	}, [shown]);
	useEffect(() => {
		if (!open) return;
		let stale = false;
		async function load() {
			setPortrait(undefined);
			save(undefined);
			preview(undefined);
			say("Đang kiểm tra bảng mẫu…");
			const jpg =
				data ??
				BoardImage.parse(await request(apiBase, path + "/image/" + digest))
					.data;
			const hash =
				digest ??
				Array.from(
					new Uint8Array(
						await crypto.subtle.digest(
							"SHA-256",
							Uint8Array.from(atob(jpg), (c) => c.charCodeAt(0)),
						),
					),
					(b) => b.toString(16).padStart(2, "0"),
				).join("");
			await verifiedBytes(jpg, hash);
			if (stale) return;
			const response = await sheetRequest(plan, hash, "load");
			if (stale) return;
			if (!response.ok && response.status !== 404) throw Error();
			if (response.ok) {
				const image = await response.blob();
				if (stale) return;
				save(image);
			}
			const pending = await sheetRequest(plan, hash, "pending");
			if (stale) return;
			if (pending.ok) {
				const id = await pending.text();
				const review = await sheetRequest(plan, hash, "review", id);
				if (!review.ok) throw Error();
				const image = await review.blob();
				if (stale) return;
				preview({ id, image });
				setPortrait({ hash, jpg });
				say("Bảng đang chờ duyệt. Kiểm tra góc nhìn, biểu cảm và phụ kiện.");
				return;
			}
			if (pending.status !== 404) throw Error();
			setPortrait({ hash, jpg });
			say(response.ok ? "Đã duyệt trên máy này." : "Chưa có bảng được duyệt.");
		}
		load().catch(() => {
			if (!stale)
				say(
					"Không đọc được ảnh hoặc bảng mẫu. Kiểm tra quyền chủ workspace và dịch vụ Flow trên máy.",
				);
		});
		return () => {
			stale = true;
		};
	}, [open, apiBase, path, digest, data, plan]);
	async function run(action: "approve" | "discard" | "generate") {
		if (active.current || !portrait) return;
		if (
			action === "generate" &&
			!confirm(
				"Gửi ảnh mẫu đang hiển thị tới Google Flow để tạo 1 bảng góc nhìn và biểu cảm khi giá 0 credit? Chỉ tiếp tục nếu bạn có quyền tải ảnh này lên.\n\n" +
					prompt,
			)
		)
			return;
		active.current = true;
		lock(true);
		say(
			action !== "generate"
				? "Đang lưu…"
				: "Đang tạo một bảng mẫu. Giữ trang mở…",
		);
		try {
			if (action !== "generate" && draft) {
				const result = await sheetRequest(
					plan,
					portrait.hash,
					action,
					draft.id,
				);
				if (!result.ok)
					throw Error("Không lưu được bảng. Hãy kiểm tra dịch vụ Flow.");
				if (action === "discard") {
					preview(undefined);
					say(saved ? "Giữ bảng đã duyệt." : "Đã bỏ bản xem thử.");
					return;
				}
				save(draft.image);
				preview(undefined);
				say("Đã duyệt và lưu trên máy này.");
			} else if (action === "generate") {
				const id = crypto.randomUUID();
				const image = await generateLocal(
					plan,
					{
						id,
						kind: "image",
						slot: 0,
						image: "",
						reference: portrait.jpg,
						prompt,
						limit: 0,
					},
					new AbortController().signal,
				);
				preview({ image, id });
				say(
					"Kiểm tra ba góc toàn thân, ba biểu cảm, màu, tỷ lệ và phụ kiện trước khi duyệt.",
				);
			}
		} catch (e) {
			say(e instanceof Error ? e.message : "Kiểm tra Flow trước khi thử lại.");
		} finally {
			lock(false);
			active.current = false;
		}
	}
	if (!available) return null;
	return (
		<details
			className={css.sheet}
			onToggle={(e) => {
				if (e.currentTarget.open) expand(true);
			}}
		>
			<summary>Góc nhìn và biểu cảm · {name}</summary>
			{open && (
				<div className={css.panel}>
					<span>
						3 góc toàn thân và 3 biểu cảm trong một ảnh. Bảng đã duyệt được lưu
						riêng theo ảnh gốc trên máy chạy Flow.
					</span>
					{url && (
						<span>
							So với ảnh gốc trước khi duyệt. Kiểm tra đủ 6 ô, dáng đứng cân
							bằng, hướng mắt, các khớp, màu và bên đeo phụ kiện. Bỏ bản thử nếu
							chi bị dính, thừa hoặc thiếu.
						</span>
					)}
					<div className={css.pair}>
						{portrait && (
							<Image
								unoptimized
								width={216}
								height={384}
								src={"data:image/jpeg;base64," + portrait.jpg}
								alt={"Ảnh gốc " + name}
							/>
						)}
						{url && (
							<Image
								unoptimized
								width={405}
								height={720}
								src={url}
								alt={"Bảng góc nhìn và biểu cảm " + name}
							/>
						)}
					</div>
					<span role="status">{status}</span>
					{url && (
						<a href={url} download={name + "-model-sheet.png"}>
							Tải bảng PNG
						</a>
					)}
					{saved && !draft && portrait && (
						<RigPanel
							stage={stage}
							name={name}
							key={portrait.hash}
							sheet={saved}
							scope={plan + "." + portrait.hash}
						/>
					)}
					{draft ? (
						<>
							<button
								type="button"
								disabled={busy}
								onClick={() => run("approve")}
							>
								{saved ? "Duyệt thay bảng cũ" : "Duyệt và lưu bảng"}
							</button>
							<button
								type="button"
								className="secondary"
								disabled={busy}
								onClick={() => run("discard")}
							>
								Bỏ bản xem thử
							</button>
						</>
					) : (
						<button
							type="button"
							disabled={busy || !portrait}
							onClick={() => run("generate")}
						>
							Tạo 1 bảng bằng Flow · 0 credit
						</button>
					)}
				</div>
			)}
		</details>
	);
}
