import { type Action, motion, type Pose } from "./biped-motion";
import { speechMotion } from "./tep-speech";

export const fps = 30;
export const frames = 300;
export type Direction = {
	action: Action;
	delay: number;
	gain: number;
	x: number;
	y: number;
};
export type Artist = (
	c: CanvasRenderingContext2D,
	p: Pose,
	active: number,
) => unknown;
export function choice(instruction: string, narration: string) {
	const match = /^(wave|blink|tilt|raise|point|rest)\.(?:\s|$)/i.exec(
		instruction.trim(),
	);
	if (match)
		return { action: match[1].toLowerCase() as Action, explicit: true };
	const action: Action = /xin chào|tạm biệt|chào bạn/i.test(narration)
		? "wave"
		: /nhìn|ở đây|chỉ vào/i.test(narration)
			? "point"
			: /giơ tay/i.test(narration)
				? "raise"
				: /\?|vì sao|thắc mắc/i.test(narration)
					? "tilt"
					: "blink";
	return { action, explicit: false };
}
export function timeline(bytes: Uint8Array, text: string) {
	if (!bytes.length || bytes.length > 320000 || bytes.length % 2)
		throw Error("Bản thu cần dài tối đa 10 giây.");
	const voice = speechMotion(
		bytes,
		Math.ceil((bytes.length * fps) / 32000),
		fps,
		text,
	);
	return (frame: number, d: Direction, scale: number) => {
		const t = frame / fps;
		// Play each gesture once. Ease the last second into a listening pose,
		// then keep breathing and blinking instead of restarting mid-sentence.
		const pose = motion(d.action, Math.min(t, 6), scale);
		if (t > 5 && d.action !== "rest") {
			const idle = motion("blink", t, scale);
			const f = Math.min(1, t - 5),
				blend = f * f * (3 - 2 * f);
			pose.angles = pose.angles.map(
				(a, i) => a * (1 - blend) + idle.angles[i] * blend,
			);
			pose.blink = idle.blink;
			for (const k of ["tail", "shift", "breath", "scarf"] as const)
				pose[k] *= 1 - blend;
			if (t > 6) {
				const phase = ((t - 6) * Math.PI) / 2;
				pose.shift = 0.85 * scale * (1 - Math.cos(phase * 2));
				if (d.action === "wave")
					pose.angles[1] = 3.5 * Math.sin(phase) * Math.sin(phase / 2);
			}
		}
		const k = frame - Math.round((d.delay * fps) / 1000);
		const mouth = voice[k];
		pose.speech = {
			opening: Math.min(1, (mouth?.opening ?? 0) * d.gain),
			spread: mouth?.spread ?? 0,
			x: d.x,
			y: d.y,
		};
		pose.angles[1] += (mouth?.nod ?? 0) * 2.2;
		return pose;
	};
}
export function soundtrack(bytes: Uint8Array) {
	const pcm = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	const buffer = new AudioBuffer({
		numberOfChannels: 1,
		length: 160000,
		sampleRate: 16000,
	});
	const data = buffer.getChannelData(0);
	for (let i = 0; i < bytes.length / 2; i++)
		data[i] = pcm.getInt16(2 * i, true) / 32768;
	return buffer;
}
