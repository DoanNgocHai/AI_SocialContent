import { useEffect, useMemo, useRef, useState } from "react";
import { type Action, actions, motion } from "./biped-motion";
import css from "./character-designer.module.css";
import { frontModel } from "./front-model";
import {
	drawMuop,
	jointNames,
	muop,
	muopSheet,
	type Rig,
	validRig,
} from "./muop-rig";
import { Performance, type Stage } from "./performance-panel";

type Front = Awaited<ReturnType<typeof frontModel>>;
const original = {
	model: muop,
	valid: validRig,
	limit: 10,
	names: jointNames,
	scale: 1,
	prepare:
		(rig: Rig) =>
		(
			c: CanvasRenderingContext2D,
			p: ReturnType<typeof motion>,
			active: number,
		) =>
			drawMuop(c, rig, p, active),
};
export function RigPanel({
	stage,
	sheet,
	scope,
	name,
}: {
	stage?: Stage;
	sheet: Blob;
	scope: string;
	name: string;
}) {
	const [result, set] = useState<{
		sheet: Blob;
		hash: string;
		front?: Front;
		error?: string;
	}>();
	useEffect(() => {
		let stale = false;
		async function load() {
			const bytes = await crypto.subtle.digest(
				"SHA-256",
				await sheet.arrayBuffer(),
			);
			const hash = Array.from(new Uint8Array(bytes), (n) =>
				n.toString(16).padStart(2, "0"),
			).join("");
			const front = hash === muopSheet ? undefined : await frontModel(sheet);
			if (!stale) set({ sheet, hash, front });
		}
		load().catch(() => {
			if (!stale)
				set({
					sheet,
					hash: "",
					error:
						"Chưa tách được lớp. Cần ô đầu chính diện, nền trơn, thấy rõ cổ, hai chân và khoảng trống giữa tay với thân.",
				});
		});
		return () => {
			stale = true;
		};
	}, [sheet]);
	if (result?.sheet !== sheet) return <span role="status">Đang tìm khớp…</span>;
	if (result.error) return <span role="status">{result.error}</span>;
	const storage =
		(result.front ? "ns.front.1." : "ns.rig.1.") + scope + "." + result.hash;
	return (
		<RigEditor
			stage={stage}
			key={storage}
			storage={storage}
			front={result.front}
			name={result.front ? name : "Mướp"}
		/>
	);
}

export function RigEditor({
	stage,
	storage,
	front,
	name = "Mướp",
}: {
	stage?: Stage;
	storage: string;
	front?: Front;
	name?: string;
}) {
	const { model, valid, limit, names, scale, prepare } = front ?? original;
	const [action, select] = useState<Action>(front ? "rest" : "wave");
	const [rig, edit] = useState(model);
	const draw = useMemo(() => prepare(rig), [rig, prepare]);
	const [index, choose] = useState(1);
	const [playing, play] = useState(false);
	const [bones, show] = useState(false);
	const [at, seek] = useState(0);
	const [status, say] = useState("");
	const [versions, list] = useState<Rig[]>([]);
	const canvas = useRef<HTMLCanvasElement>(null);
	useEffect(() => {
		try {
			const all = JSON.parse(localStorage.getItem(storage) ?? "[]");
			if (Array.isArray(all) && all.every(valid)) {
				list(all);
				edit(all.at(-1) ?? model);
			}
		} catch {
			say("Không đọc được hiệu chỉnh trên trình duyệt.");
		}
	}, [storage, valid, model]);
	const time = useRef(0);
	useEffect(() => {
		const node = canvas.current;
		const c = node?.getContext("2d");
		if (!c) return;
		let id = 0,
			prev = performance.now(),
			lastLabel = 0;
		const tick = (now: number) => {
			if (playing) {
				time.current =
					(time.current + Math.min(0.055, Math.max(0, now - prev) / 1000)) % 6;
				prev = now;
				if (now - lastLabel >= 100) {
					seek(time.current);
					lastLabel = now;
				}
				id = requestAnimationFrame(tick);
			}
			draw(c, motion(action, time.current, scale), bones ? index : -1);
		};
		tick(prev);
		return () => cancelAnimationFrame(id);
	}, [playing, draw, bones, index, action, scale]);
	function scrub(n: number) {
		time.current = n;
		seek(n);
		play(false);
		const c = canvas.current?.getContext("2d");
		if (c) draw(c, motion(action, n, scale), bones ? index : -1);
	}
	function adjust(axis: number, n: number) {
		const next = structuredClone(rig);
		next.points[index][axis] = n;
		if (valid(next)) {
			edit(next);
			say("Chưa lưu hiệu chỉnh.");
		} else say("Khớp vượt giới hạn hoặc sai thứ tự. Hãy kiểm tra vị trí.");
	}
	function save() {
		const all = [...versions, rig].slice(-10);
		try {
			localStorage.setItem(storage, JSON.stringify(all));
			list(all);
			say("Đã lưu trên trình duyệt này. Giữ 10 bản gần nhất.");
		} catch {
			say("Không lưu được. Kiểm tra dung lượng và quyền lưu của trình duyệt.");
		}
	}
	return (
		<section className={css.panel} aria-label={"Bộ xương " + name}>
			<strong>{name} · Bộ xương hai chân</strong>
			{front && (
				<span>
					Bản tách lớp thử nghiệm từ ô chính diện. Kiểm tra mắt, cổ, vai, khuỷu
					và hông trước khi lưu. Nếu tay dính vào thân hoặc phụ kiện bị cắt, hãy
					giữ bản gốc.
				</span>
			)}
			<label>
				Động tác
				<select
					value={action}
					onChange={(e) => {
						select(e.target.value as Action);
						scrub(0);
						show(false);
					}}
				>
					{Object.entries(actions).map(([id, label]) => (
						<option key={id} value={id}>
							{label}
						</option>
					))}
				</select>
			</label>
			<canvas
				ref={canvas}
				width={720}
				height={840}
				className={css.rig}
				aria-label={"Kiểm tra khớp " + name}
			/>
			<div className={css.controls}>
				<button
					type="button"
					onClick={() => {
						if (playing) seek(time.current);
						if (action === "rest") select("wave");
						play(!playing);
						if (!playing) show(false);
					}}
				>
					{playing ? "Dừng thử" : "Thử chuyển động"}
				</button>
				<button
					className="secondary"
					type="button"
					aria-pressed={bones}
					onClick={() => show(!bones)}
				>
					{bones ? "Ẩn khớp" : "Hiện khớp"}
				</button>
			</div>
			<label>
				Thời điểm thử · {at.toFixed(2)} giây
				<input
					type="range"
					min={0}
					max={6}
					step={0.05}
					value={at}
					onChange={(e) => {
						scrub(Number(e.target.value));
					}}
				/>
			</label>
			<label>
				Khớp cần chỉnh
				<select
					value={index}
					onChange={(e) => {
						choose(Number(e.target.value));
						show(true);
					}}
				>
					{names.map((name, i) => (
						<option key={name} value={i}>
							{name}
						</option>
					))}
				</select>
			</label>
			{["Ngang", "Dọc"].map((name, i) => (
				<label key={name}>
					{name} · {rig.points[index][i]}
					<input
						type="range"
						min={model.points[index][i] - limit}
						max={model.points[index][i] + limit}
						value={rig.points[index][i]}
						onChange={(e) => {
							show(true);
							adjust(i, Number(e.target.value));
						}}
					/>
				</label>
			))}
			<div className={css.controls}>
				<button type="button" onClick={save}>
					Lưu bộ khớp
				</button>
				<button
					className="secondary"
					type="button"
					onClick={() => {
						edit(model);
						say("Đã đặt lại trong bản xem thử.");
					}}
				>
					Về mẫu gốc
				</button>
			</div>
			{versions.length > 0 && (
				<label>
					Bản đã lưu
					<select
						value=""
						onChange={(e) => {
							if (e.target.value) {
								edit(versions[Number(e.target.value) - 1]);
								say("Đã mở bản " + e.target.value);
							}
						}}
					>
						<option value="">Chọn để xem lại</option>
						{versions
							.map((_, i) => i + 1)
							.map((n) => (
								<option key={n} value={n}>
									Bản {n}
								</option>
							))}
					</select>
				</label>
			)}
			<span role="status">{status}</span>
			<Performance
				stage={stage}
				storage={storage}
				front={!!front}
				scale={scale}
				draw={draw}
			/>
		</section>
	);
}
