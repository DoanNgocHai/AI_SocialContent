import type { SequenceShot } from "@ns/contracts";
import {
	BufferTarget,
	CanvasSource,
	canEncodeVideo,
	Mp4OutputFormat,
	Output,
} from "mediabunny";
import { sceneVoice } from "./scene-voice";
import { createArtist } from "./tep-art";

import { speechMotion } from "./tep-speech";

const fps = 30;
const video = { width: 720, height: 1280, bitrate: 4_000_000 };

export async function renderTep(
	apiBase: string,
	path: string,
	shot: SequenceShot,
	asset: number,
	signal: AbortSignal,
	progress: (percent: number) => void,
) {
	if (shot.durationMs > 10000)
		throw Error("Hãy chia khung dài hơn 10 giây trước khi dựng Tép.");
	if (!globalThis.isSecureContext || !(await canEncodeVideo("avc", video)))
		throw Error(
			"Trình duyệt chưa hỗ trợ mã hóa H.264. Hãy mở Studio bằng Chrome trên localhost hoặc dùng clip dựng sẵn.",
		);
	const canvas = document.createElement("canvas");
	canvas.width = video.width;
	canvas.height = video.height;
	const context = canvas.getContext("2d", { alpha: false });
	if (!context) throw Error("Không mở được Canvas 2D.");
	const paint = createArtist(context);
	const frames = Math.ceil((shot.durationMs * fps) / 1000);
	const voice = shot.voiceDigest
		? speechMotion(
				await sceneVoice(apiBase, path, shot, signal),
				frames,
				fps,
				shot.narration,
			)
		: [];
	const target = new BufferTarget();
	const output = new Output({
		format: new Mp4OutputFormat({ fastStart: "in-memory" }),
		target,
	});
	const source = new CanvasSource(canvas, {
		codec: "avc",
		bitrate: video.bitrate,
		keyFrameInterval: 1,
	});
	output.addVideoTrack(source, { frameRate: fps });
	signal.throwIfAborted();
	await output.start();
	let data = "";
	try {
		// Upload requires >=3 s. Only the tail is padded, never stretch the action.
		const total = Math.max(fps * 3, frames);
		for (let k = 0; k < total; k++) {
			signal.throwIfAborted();
			if (k < frames)
				paint(
					asset,
					k / (frames - 1),
					k / fps,
					voice[k]?.opening ?? 0,
					voice[k]?.spread ?? 0,
					voice[k]?.nod ?? 0,
				);
			if (k === Math.floor(frames * 0.64))
				data = canvas.toDataURL("image/jpeg", 0.94).split(",")[1];
			await source.add(k / fps, 1 / fps);
			if (k % 12 === 0) {
				progress(Math.round((100 * (k + 1)) / total));
				await new Promise((resolve) => setTimeout(resolve, 0));
			}
		}
		source.close();
		await output.finalize();
	} catch (e) {
		await output.cancel().catch(() => {});
		throw e;
	}
	const buffer = target.buffer;
	if (!buffer || buffer.byteLength > 15 * 1024 * 1024 || !data)
		throw Error("Không thể lưu clip Tép trong giới hạn 15 MB.");
	return {
		data,
		file: new File([buffer], "tep-local.mp4", { type: "video/mp4" }),
	};
}
