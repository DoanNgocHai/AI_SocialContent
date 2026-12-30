import {
	AudioBufferSource,
	BufferTarget,
	CanvasSource,
	canEncodeAudio,
	canEncodeVideo,
	Mp4OutputFormat,
	Output,
} from "mediabunny";
import { fps, frames } from "./performance";
export async function exportPerformance(
	paint: (c: CanvasRenderingContext2D, k: number) => void,
	audio: AudioBuffer,
	signal: AbortSignal,
	progress: (n: number) => void,
) {
	const canvas = document.createElement("canvas");
	canvas.width = 720;
	canvas.height = 1280;
	const c = canvas.getContext("2d", { alpha: false });
	const bitrate = 4000000;
	if (
		!c ||
		!(await canEncodeVideo("avc", { width: 720, height: 1280, bitrate }))
	)
		throw Error("Cần Chrome hỗ trợ H.264 trên localhost.");
	const offline = new OfflineAudioContext(1, 480000, 48000);
	const node = offline.createBufferSource();
	node.buffer = audio;
	node.connect(offline.destination);
	node.start();
	const mix = await offline.startRendering();
	const options = { sampleRate: 48000, numberOfChannels: 1, bitrate: 96000 };
	const codec = (await canEncodeAudio("aac", options)) ? "aac" : "opus";
	if (!(await canEncodeAudio(codec, options)))
		throw Error("Trình duyệt chưa hỗ trợ mã hóa âm thanh.");
	const target = new BufferTarget(),
		output = new Output({
			format: new Mp4OutputFormat({ fastStart: "in-memory" }),
			target,
		});
	const video = new CanvasSource(canvas, {
		codec: "avc",
		bitrate,
		keyFrameInterval: 1,
	});
	const sound = new AudioBufferSource({ codec, bitrate: options.bitrate });
	output.addVideoTrack(video, { frameRate: fps });
	output.addAudioTrack(sound);
	signal.throwIfAborted();
	await output.start();
	try {
		await sound.add(mix);
		sound.close();
		for (let i = 0; i < frames; i++) {
			signal.throwIfAborted();
			paint(c, i);
			await video.add(i / fps, 1 / fps);
			if (i % 10 === 0) {
				progress(Math.floor((100 * i) / frames));
				await new Promise((resolve) => setTimeout(resolve, 0));
			}
		}
		video.close();
		await output.finalize();
	} catch (e) {
		await output.cancel().catch(() => {});
		throw e;
	}
	signal.throwIfAborted();
	if (!target.buffer) throw Error("Xuất MP4 chưa thành công.");
	return new Blob([target.buffer], { type: "video/mp4" });
}
