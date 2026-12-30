import type { SequenceShot } from "@ns/contracts";
import { useEffect, useMemo, useRef, useState } from "react";
import { shotVoice, wav } from "../media/studio-media";
import { type Action, actions } from "./biped-motion";
import css from "./character-designer.module.css";
import {
	type Artist,
	choice,
	type Direction,
	fps,
	frames,
	soundtrack,
	timeline,
} from "./performance";
import { sceneVoice } from "./scene-voice";

export type Stage = {
	apiBase: string;
	path: string;
	shots: SequenceShot[];
	lead: string;
};
type Editor = {
	stage?: Stage;
	storage: string;
	draw: Artist;
	scale: number;
	front: boolean;
};
export function Performance(props: Editor) {
	const { stage } = props;
	const [open, toggle] = useState(false);
	const [id, select] = useState("");
	const shot = stage?.shots.find((s) => s.id === id);
	const valid =
		!shot?.characters || (!!stage && shot.characters.includes(stage.lead));
	return (
		<details onToggle={(e) => toggle(e.currentTarget.open)}>
			<summary>Khẩu hình và xuất MP4 · 10 giây</summary>
			{open && (
				<div className={css.panel}>
					{!!stage?.shots.length && (
						<label>
							Khung theo kịch bản
							<select value={id} onChange={(e) => select(e.target.value)}>
								<option value="">Thử với bản thu trên máy</option>
								{stage.shots.map((s, i) => (
									<option key={s.id} value={s.id}>
										{i + 1} · {s.scene} · {s.narration.slice(0, 40)}
									</option>
								))}
							</select>
						</label>
					)}
					{!valid ? (
						<span>Nhân vật chính không xuất hiện trong khung này.</span>
					) : id && !shot ? (
						<span>Hãy chọn lại khung.</span>
					) : (
						<Take
							{...props}
							shot={shot}
							key={JSON.stringify([
								stage?.path,
								shot?.id,
								shot?.narration,
								shot?.motion,
								shot?.voiceDigest,
							])}
						/>
					)}
				</div>
			)}
		</details>
	);
}

function Take({
	stage,
	shot,
	storage,
	scale,
	front,
	draw,
}: Editor & { shot?: SequenceShot }) {
	const key = storage + ".scene.1." + stage?.path + "." + shot?.id;
	const [text, describe] = useState(shot?.narration ?? "");
	const [bytes, load] = useState<Uint8Array>();
	const [manual, choose] = useState<Action | "">(() => {
		if (!shot) return "";
		try {
			const saved = localStorage.getItem(key);
			return saved && Object.hasOwn(actions, saved) ? (saved as Action) : "";
		} catch {
			return "";
		}
	});
	const [delay, shift] = useState(0),
		[gain, adjust] = useState(1),
		[x, moveX] = useState(0),
		[y, moveY] = useState(0);
	const hint = choice(shot?.motion ?? "", text);
	const direction: Direction = {
		action: manual || hint.action,
		delay,
		gain,
		x,
		y,
	};
	const [message, say] = useState("");
	const [busy, lock] = useState(false);
	const [result, finish] = useState<Blob>();
	const exporting = useRef<AbortSignal | null>(null);
	const pending = useRef<AbortController | null>(null);
	const canvas = useRef<HTMLCanvasElement>(null),
		audio = useRef<HTMLAudioElement>(null);
	const [download, link] = useState("");
	const pose = useMemo(
		() => (bytes ? timeline(bytes, text) : undefined),
		[bytes, text],
	);
	const [reviewed, review] = useState(false);
	const action = direction.action;
	const paint = useMemo(
		() =>
			pose
				? (c: CanvasRenderingContext2D, k: number) =>
						draw(c, pose(k, { action, delay, gain, x, y }, scale), -1)
				: undefined,
		[pose, draw, action, delay, gain, x, y, scale],
	);
	useEffect(() => () => pending.current?.abort(), []);
	useEffect(() => {
		if (!bytes || !audio.current) return;
		let raw = "";
		for (let i = 0; i < bytes.length; i += 8192)
			raw += String.fromCharCode(...bytes.subarray(i, i + 8192));
		const src = wav([btoa(raw)]);
		const el = audio.current;
		el.src = src;
		return () => {
			el.pause();
			URL.revokeObjectURL(src);
		};
	}, [bytes]);
	useEffect(() => {
		review(false);
		say("");
		finish(undefined);
		link("");
		const el = audio.current,
			c = canvas.current?.getContext("2d");
		if (!paint || !el || !c) return;
		let req = 0;
		function render() {
			cancelAnimationFrame(req);
			if (!paint || !el || !c) return;
			paint(c, Math.min(frames - 1, Math.floor(el.currentTime * fps)));
			if (!el.paused) req = requestAnimationFrame(render);
		}
		render();
		el.onplay = render;
		el.onseeked = render;
		el.onpause = render;
		return () => {
			cancelAnimationFrame(req);
			el.onplay = null;
			el.onseeked = null;
			el.onpause = null;
			el.pause();
			if (exporting.current === pending.current?.signal)
				pending.current?.abort();
		};
	}, [paint]);
	useEffect(() => {
		if (!result) return;
		const url = URL.createObjectURL(result);
		link(url);
		return () => URL.revokeObjectURL(url);
	}, [result]);
	async function run(fn: (signal: AbortSignal) => Promise<void>) {
		if (busy) return;
		const ctrl = new AbortController();
		pending.current = ctrl;
		lock(true);
		say("");
		try {
			await fn(ctrl.signal);
		} catch (e) {
			say(
				ctrl.signal.aborted
					? "Đã dừng."
					: e instanceof Error
						? e.message
						: "Không thể hoàn tất.",
			);
		} finally {
			lock(false);
		}
	}
	function read(file?: File) {
		void run(async (signal) => {
			load(undefined);
			if (file && file.size > 32000000) throw Error("Chọn bản thu dưới 32 MB.");
			const pcm = file
				? Uint8Array.from(atob(await shotVoice(file)), (c) => c.charCodeAt(0))
				: shot && stage
					? await sceneVoice(stage.apiBase, stage.path, shot, signal)
					: undefined;
			signal.throwIfAborted();
			if (!pcm || pcm.length > 320000)
				throw Error("Hãy chia bản thu dài hơn 10 giây trước khi thử.");
			load(pcm);
		});
	}
	return (
		<>
			<fieldset disabled={busy}>
				<label>
					Lời nhân vật
					<textarea
						value={text}
						maxLength={600}
						onChange={(e) => describe(e.target.value)}
					/>
				</label>
				<label>
					Động tác của khung
					<select
						value={manual}
						onChange={(e) => {
							const v = e.target.value as Action | "";
							choose(v);
							if (shot)
								try {
									if (v) localStorage.setItem(key, v);
									else localStorage.removeItem(key);
								} catch {
									say("Không lưu được lựa chọn trên máy.");
								}
						}}
					>
						<option value="">
							{hint.explicit ? "Theo kịch bản" : "Gợi ý theo lời"} ·{" "}
							{actions[hint.action]}
						</option>
						{Object.entries(actions).map(([v, label]) => (
							<option key={v} value={v}>
								{label}
							</option>
						))}
					</select>
				</label>
				{shot && (
					<span>
						Động tác thay thủ công được nhớ theo khung trên trình duyệt này.
					</span>
				)}
				{shot?.voiceDigest && stage && (
					<button type="button" onClick={() => read()}>
						Dùng giọng của khung
					</button>
				)}
				<label>
					Bản thu cục bộ · 0,5 đến 10 giây
					<input
						type="file"
						accept="audio/*"
						onChange={(e) => {
							const f = e.target.files?.[0];
							e.target.value = "";
							if (f) read(f);
						}}
					/>
				</label>
				{bytes && (
					<>
						<span>
							Giọng dài {(bytes.length / 32000).toFixed(2)} giây. Phần còn lại
							giữ im lặng. Chỉnh ở đoạn cần kiểm tra rồi duyệt để xuất.
						</span>
						<canvas
							ref={canvas}
							width={360}
							height={640}
							className={css.rig}
							aria-label="Xem khẩu hình"
						/>
						<audio
							ref={audio}
							controls
							style={{ width: "100%" }}
							aria-label="Phát thử bản thu"
						>
							<track kind="captions" />
						</audio>
						<label>
							Độ mở miệng · {Math.round(gain * 100)}%
							<input
								type="range"
								min={0}
								max={1.5}
								step={0.05}
								value={gain}
								onChange={(e) => adjust(Number(e.target.value))}
							/>
						</label>
						<label>
							Trễ khẩu hình · {delay} ms
							<input
								type="range"
								min={-500}
								max={500}
								step={50}
								value={delay}
								onChange={(e) => shift(Number(e.target.value))}
							/>
						</label>
						{front && (
							<>
								{[x, y].map((v, i) => (
									<label key={i === 0 ? "x" : "y"}>
										{i === 0 ? "Ngang miệng" : "Dọc miệng"} · {v}
										<input
											type="range"
											min={-32}
											max={32}
											value={v}
											onChange={(e) =>
												(i ? moveY : moveX)(Number(e.target.value))
											}
										/>
									</label>
								))}
							</>
						)}
						<button
							type="button"
							disabled={reviewed}
							onClick={() => {
								audio.current?.pause();
								review(true);
							}}
						>
							{reviewed ? "Đã duyệt bản thử" : "Duyệt khẩu hình và động tác"}
						</button>
						<button
							type="button"
							disabled={!reviewed || !paint}
							onClick={() =>
								void run(async (signal) => {
									if (!paint) return;
									exporting.current = signal;
									audio.current?.pause();
									finish(undefined);
									link("");
									const { exportPerformance } = await import(
										"./performance-export"
									);
									const blob = await exportPerformance(
										paint,
										soundtrack(bytes),
										signal,
										(n) => say("Đang dựng " + n + "%"),
									);
									signal.throwIfAborted();
									finish(blob);
									say("Đã dựng xong trên máy.");
								})
							}
						>
							Xuất MP4 có giọng · 10 giây
						</button>
					</>
				)}
			</fieldset>
			{busy && (
				<button type="button" onClick={() => pending.current?.abort()}>
					Dừng xử lý
				</button>
			)}
			<span role="status">{message}</span>
			{download && (
				<a download="nhan-vat-2d.mp4" href={download}>
					Tải MP4 có giọng
				</a>
			)}
		</>
	);
}
