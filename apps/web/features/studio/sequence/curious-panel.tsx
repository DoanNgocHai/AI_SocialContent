import { BoardAsset, BoardImage, type SeriesProfile } from "@ns/contracts";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { request } from "../../../lib/api";
import {
	flowSession,
	generateLocal,
	registerCharacter,
} from "../flow/flow-local";
import { photo } from "../media/studio-media";
import { verifiedBytes } from "./image-queue";
import css from "./sequence.module.css";
import { Frame } from "./sequence-gallery";
import { tepDigest } from "./tep-library";

const tep = {
	curious: true,
	name: "Tép khám phá",
	cast: "Tò mò, hài hước, thích tự thử trước khi kết luận.",
	setting:
		"Sân thượng có mái hiên sọc san hô và kem, bàn gỗ sáng. Qua kính lúp chuyển sang thế giới vi mô rồi trở về điểm xuất phát.",
	look: "Original 2D cartoon, rounded silhouettes, navy outlines, mint and coral palette, flat shadows, expressive eyes.",
	characters: [
		{
			name: "Tép",
			appearance:
				"Tắc kè xanh bạc hà, đầu tròn, mắt to, đuôi cuộn, ba chấm má, ngón chân tròn.",
			wardrobe:
				"Kính tròn vàng, khăn cam, túi da nâu đeo chéo có khóa hình sao vàng bốn cánh.",
		},
	],
} as const;
export function curiousProfile(): SeriesProfile {
	return {
		...tep,
		characters: [{ ...tep.characters[0], id: crypto.randomUUID() }],
	};
}
const variants = [
	"compact silhouette, two-head proportions, lively eyes",
	"longer limbs, adventurous explorer pose",
	"round oversized head, tiny feet, mischievous smile",
	"angular silhouette, one raised eyebrow, thoughtful stance",
];
type Props = {
	apiBase: string;
	path: string;
	planPath: string;
	profile: SeriesProfile;
	change: (v: SeriesProfile) => void;
	run: (fn: () => Promise<void>) => Promise<void>;
	save: () => void;
	dirty: boolean;
};
export function CuriousPanel({
	apiBase,
	path,
	planPath,
	profile,
	change,
	run,
	save,
	dirty,
}: Props) {
	const lead = profile.characters?.[0];
	const [samples, setSamples] = useState<
		{ data: string; key: string; id: string }[]
	>([]);
	const [status, say] = useState("");
	const [idea, describe] = useState("");
	const [registered, mark] = useState("");
	const pending = useRef<AbortController | null>(null);
	useEffect(() => () => pending.current?.abort(), []);
	if (!lead) return <small>Thêm nhân vật chính để tạo mẫu.</small>;
	const hero = lead;
	const key = JSON.stringify([
		idea,
		hero.name,
		hero.appearance,
		hero.wardrobe,
		profile.look,
		profile.cast,
	]);
	const list = samples.filter((s) => s.key === key);
	const ready = hero.name.trim() && profile.name.trim();
	async function register() {
		const name = hero.name.trim();
		if (!hero.portrait || dirty || !name) return;
		if (!/^[\p{L}\p{N}_][\p{L}\p{N}_ .'-]{0,39}$/u.test(name))
			throw Error(
				"Hãy dùng tên nhân vật chỉ gồm chữ, số, khoảng trắng, dấu chấm hoặc gạch nối.",
			);
		if (
			!confirm(
				"Tạo dự án mới trên tài khoản Google Flow và tải ảnh đã chọn cùng tên " +
					name +
					" lên Flow Characters? Chỉ lưu ảnh, không tạo thêm nội dung. Nếu đã lưu, hãy hủy để tránh tạo bản trùng.",
			)
		)
			return;
		const frame = BoardImage.parse(
			await request(apiBase, path + "/image/" + hero.portrait, {}, 30000),
		);
		await verifiedBytes(frame.data, hero.portrait);
		say("Đang lưu vào Flow Characters…");
		try {
			await registerCharacter(planPath, name, frame.data);
			mark(hero.portrait + name);
			say(
				"Đã lưu trong dự án NextSocial Character " +
					name +
					" trên Flow. Studio tiếp tục dùng ảnh đã duyệt.",
			);
		} catch {
			say("Chưa xác nhận được. Kiểm tra dự án trong Flow trước khi thử lại.");
		}
	}
	const preset = tep.characters[0];
	const offerTep =
		!idea.trim() &&
		!hero.portrait &&
		hero.appearance === preset.appearance &&
		hero.wardrobe === preset.wardrobe &&
		profile.look === tep.look &&
		!list.length;
	async function chooseTep() {
		const res = await fetch("/studio/tep-portrait.jpg", { redirect: "error" });
		if (!res.ok) throw Error("Không tải được ảnh Tép.");
		const bytes = new Uint8Array(await res.arrayBuffer());
		const data = btoa(
			Array.from(bytes, (n) => String.fromCharCode(n)).join(""),
		);
		await verifiedBytes(data, tepDigest);
		await accept(data);
	}
	async function design() {
		if (
			!confirm(
				"Gửi mô tả nhân vật chính tới Google Flow để tạo tối đa 4 ảnh riêng? Chỉ tạo khi Flow báo 0 credit. Bạn chọn ảnh trước khi lưu.",
			)
		)
			return;
		if (!(await flowSession()))
			throw Error("Chưa kết nối dịch vụ Flow trên máy này.");
		const ctrl = new AbortController();
		pending.current = ctrl;
		const batch = crypto.randomUUID();
		setSamples([]);
		try {
			for (const [i, variant] of variants.entries()) {
				say("Đang tạo mẫu " + (i + 1) + "/4…");
				const prompt = [
					"Design one original recurring educational cartoon mascot. Single full body, feet and head visible, clean ivory background, 9:16, no text, no logos, no props covering face. Character name (not lettering): " +
						hero.name,
					profile.look,
					idea.trim() || [hero.appearance, hero.wardrobe].join(" "),
					profile.cast,
					"Explore: " + variant,
				].join("\n");
				const file = await generateLocal(
					planPath,
					{
						id: crypto.randomUUID(),
						slot: i,
						batch,
						last: i === 3,
						kind: "image",
						limit: 0,
						prompt,
						image: "",
					},
					ctrl.signal,
				);
				const data = await photo(file);
				if (ctrl.signal.aborted) return;
				setSamples((old) => [...old, { key, data, id: crypto.randomUUID() }]);
			}
			say("Chọn một mẫu để dùng cho các cảnh có " + hero.name + ".");
		} catch (e) {
			say("Đã dừng. Các mẫu tạo xong vẫn có thể chọn.");
			throw e;
		} finally {
			pending.current = null;
		}
	}
	async function accept(data: string) {
		const { digest } = BoardAsset.parse(
			await request(
				apiBase,
				path + "/image",
				{
					method: "POST",
					headers: { "Content-Type": "application/json", "X-NextSocial": "1" },
					body: JSON.stringify(BoardImage.parse({ mime: "image/jpeg", data })),
				},
				30000,
			),
		);
		change({
			...profile,
			characters: profile.characters?.map((p, i) =>
				i
					? p
					: {
							...p,
							...(idea.trim() ? { appearance: idea.trim(), wardrobe: "" } : {}),
							portrait: digest,
						},
			),
		});
		describe("");
		setSamples([]);
		say("Đã chọn mẫu. Lưu phân cảnh để dùng lại trên kênh.");
	}
	return (
		<div className={css.cast}>
			<strong>Nhân vật chính · {hero.name || "Chưa đặt tên"}</strong>
			<small>
				Đặt câu hỏi → thử một giả thuyết → khám phá cơ chế → trở lại tình huống
				đầu.
			</small>
			{offerTep && (
				<div className={css.row}>
					<Image
						width={72}
						height={128}
						unoptimized
						src="/studio/tep-portrait.jpg"
						alt="Tép đeo kính tròn vàng, khăn cam và túi đeo chéo"
					/>
					<button
						className="secondary"
						type="button"
						onClick={() => run(chooseTep)}
						disabled={!ready}
					>
						Dùng mẫu Tép có sẵn
					</button>
				</div>
			)}
			{hero.portrait && (
				<div className={css.portrait}>
					<Frame
						key={hero.portrait}
						apiBase={apiBase}
						path={path}
						digest={hero.portrait}
					/>
				</div>
			)}
			<label>
				Ý tưởng tạo mẫu mới
				<textarea
					maxLength={140}
					rows={2}
					placeholder="Để trống để dùng mô tả bên dưới. Hoặc mô tả nhân vật và trang phục mới…"
					value={idea}
					onChange={(e) => {
						describe(e.target.value);
						say("");
					}}
				/>
			</label>
			{idea.trim() && (
				<small>
					Khi chọn mẫu, ý tưởng này sẽ thay mô tả ngoại hình và trang phục. Đổi
					tên nhân vật và series bên dưới nếu cần.
				</small>
			)}
			<div className={css.row}>
				<button type="button" disabled={!ready} onClick={() => run(design)}>
					Tạo 4 mẫu bằng Flow
				</button>
				{hero.portrait &&
					!dirty &&
					registered !== hero.portrait + hero.name.trim() && (
						<button
							type="button"
							className="secondary"
							disabled={!ready}
							onClick={() => run(register)}
						>
							Lưu vào Flow Characters
						</button>
					)}
				{dirty && (
					<button type="button" className="secondary" onClick={save}>
						Lưu hồ sơ cùng phân cảnh
					</button>
				)}
				{hero.portrait && (
					<button
						type="button"
						className="secondary"
						onClick={() => {
							change({
								...profile,
								characters: profile.characters?.map((c, i) =>
									i ? c : { ...c, portrait: undefined },
								),
							});
							say("");
						}}
					>
						Gỡ ảnh mẫu
					</button>
				)}
			</div>
			<small role="status">{status}</small>
			{list.length > 0 && (
				<div className={css.concepts}>
					{list.map(({ data, id }, i) => (
						<button
							key={id}
							type="button"
							className="secondary"
							onClick={() => run(() => accept(data))}
						>
							<Image
								width={144}
								height={256}
								alt=""
								unoptimized
								src={"data:image/jpeg;base64," + data}
							/>
							Chọn mẫu {i + 1}
						</button>
					))}
				</div>
			)}
		</div>
	);
}
