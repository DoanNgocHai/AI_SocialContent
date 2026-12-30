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
import { CharacterDesigner, type Design } from "./character-designer";
import { CharacterSheet } from "./character-sheet";
import { characterLook, portraitPrompt, variants } from "./character-skill";
import { verifiedBytes } from "./image-queue";

import css from "./sequence.module.css";
import { Frame } from "./sequence-gallery";
import { portraitData, tep } from "./tep-profile";

export { curiousProfile } from "./tep-profile";

type Props = {
	shots: import("@ns/contracts").SequenceShot[];
	apiBase: string;
	path: string;
	planPath: string;
	submit: (cmd: object) => Promise<import("@ns/contracts").StudioResult>;
	profile: SeriesProfile;
	change: (v: SeriesProfile) => void;
	run: (fn: () => Promise<void>) => Promise<void>;
	save: () => void;
	dirty: boolean;
};
export function CuriousPanel({
	shots,
	apiBase,
	path,
	planPath,
	submit,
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
		await accept(await portraitData());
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
				const prompt = portraitPrompt(
					idea.trim() || [hero.appearance, hero.wardrobe].join(" "),
					{
						name: hero.name,
						look:
							idea.trim() && profile.look === tep.look
								? characterLook
								: profile.look,
						cast: profile.cast,
						variant,
					},
				);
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
	async function accept(data?: string, design?: Design) {
		const digest = data
			? BoardAsset.parse(
					await request(
						apiBase,
						path + "/image",
						{
							method: "POST",
							headers: {
								"Content-Type": "application/json",
								"X-NextSocial": "1",
							},
							body: JSON.stringify(
								BoardImage.parse({ mime: "image/jpeg", data }),
							),
						},
						30000,
					),
				).digest
			: undefined;
		change({
			...profile,
			look:
				(design || idea.trim()) && profile.look === tep.look
					? characterLook
					: profile.look,
			...(design ? { name: design.name + " khám phá" } : {}),
			characters: profile.characters?.map((p, i) =>
				i
					? p
					: {
							...p,
							...(design
								? {
										name: design.name,
										appearance: design.appearance,
										wardrobe: "",
									}
								: idea.trim()
									? { appearance: idea.trim(), wardrobe: "" }
									: {}),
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
			{hero.portrait && (
				<CharacterSheet
					stage={{ apiBase, path, shots, lead: hero.id }}
					key={hero.portrait}
					apiBase={apiBase}
					root={path.split("/board/")[0]}
					path={path}
					name={hero.name}
					digest={hero.portrait}
				/>
			)}
			<details>
				<summary>Đổi nhân vật · Thiết kế bằng AI hoặc tải ảnh</summary>
				<CharacterDesigner
					key={hero.id + hero.name + (hero.portrait ?? "")}
					initial={{
						name: hero.name,
						appearance: [hero.appearance, hero.wardrobe]
							.filter(Boolean)
							.join(" ")
							.slice(0, 140),
					}}
					apiBase={apiBase}
					root={path.split("/board/")[0]}
					submit={submit}
					apply={(d) => {
						if (
							confirm(
								"Thay nhân vật chính và đặt tên series “" +
									d.name +
									" khám phá”? Lời kể và mô tả cảnh cũ vẫn giữ nguyên. Hãy kiểm tra lại trước khi lưu.",
							)
						)
							void run(() => accept(d.data, d));
					}}
				/>
			</details>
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
