import type { FilmScene } from "@ns/contracts";
import { artwork, coffee } from "./coffee";

export async function photo(
	file: Blob,
	crop = 50,
	zoom = 1,
	vertical = crop,
	fit = false,
) {
	const src = URL.createObjectURL(file);
	const image = new Image();
	try {
		image.src = src;
		await image.decode();
		const { naturalWidth: w, naturalHeight: h } = image;
		if (!w || !h || w * h > 40_000_000) throw Error("Ảnh quá lớn.");
		const canvas = document.createElement("canvas");
		canvas.width = 720;
		canvas.height = 1280;
		const ctx = canvas.getContext("2d");
		if (!ctx) throw Error("Không thể tạo ảnh.");
		const scale = (fit ? Math.min : Math.max)(720 / w, 1280 / h) * zoom;
		ctx.fillStyle = fit ? "#fffaf1" : "#151b29";
		ctx.fillRect(0, 0, 720, 1280);
		ctx.drawImage(
			image,
			((720 - w * scale) * crop) / 100,
			((1280 - h * scale) * vertical) / 100,
			w * scale,
			h * scale,
		);
		for (const quality of [0.91, 0.8, 0.68, 0.5, 0.36]) {
			const jpg = canvas.toDataURL("image/jpeg", quality).split(",")[1];
			if (jpg.length <= 320000) return jpg;
		}
		throw Error("Chọn ảnh ít chi tiết hơn.");
	} finally {
		URL.revokeObjectURL(src);
	}
}
function base64(bytes: Uint8Array) {
	let result = "";
	for (let i = 0; i < bytes.length; i += 8192)
		result += String.fromCharCode(...bytes.subarray(i, i + 8192));
	return btoa(result);
}
export function voice(file: Blob) {
	return decodeVoice(file, 1600, 160000);
}
export function shotVoice(file: Blob) {
	if (file.size > 32 * 1024 * 1024) throw Error("Bản thu tối đa 32 MB.");
	return decodeVoice(file, 8000, 1920000);
}
async function decodeVoice(file: Blob, min: number, max: number) {
	const ctx = new OfflineAudioContext(1, 160000, 16000);
	const sound = await ctx.decodeAudioData(await file.arrayBuffer());
	if (sound.length > max || sound.length < min)
		throw Error(
			max === 1920000
				? "Bản thu cần dài từ 0,5 đến 120 giây."
				: "Giọng đọc cần dài từ 0,1 đến 10 giây. Hãy cắt lại bản thu.",
		);
	const bytes = new Uint8Array(2 * sound.length);
	const samples = new DataView(bytes.buffer);
	const channels = Array.from({ length: sound.numberOfChannels }, (_, i) =>
		sound.getChannelData(i),
	);
	for (let i = 0; i < sound.length; i++) {
		const mono = channels.reduce((sum, ch) => sum + ch[i], 0) / channels.length;
		samples.setInt16(
			i * 2,
			Math.round(Math.max(-1, Math.min(1, mono)) * 32767),
			true,
		);
	}
	return base64(bytes);
}
export function wav(voices: string[], slotBytes = 320000) {
	const size = voices.length * slotBytes;
	const bytes = new Uint8Array(size + 44);
	const view = new DataView(bytes.buffer);
	const header = new TextEncoder();
	bytes.set(header.encode("RIFF"));
	view.setUint32(4, size + 36, true);
	bytes.set(header.encode("WAVEfmt "), 8);
	view.setUint32(16, 16, true);
	view.setUint16(20, 1, true);
	view.setUint16(22, 1, true);
	view.setUint32(24, 16000, true);
	view.setUint32(28, 32000, true);
	view.setUint16(32, 2, true);
	view.setUint16(34, 16, true);
	bytes.set(header.encode("data"), 36);
	view.setUint32(40, size, true);
	for (const [i, pcm] of voices.entries())
		bytes.set(
			Uint8Array.from(atob(pcm), (c) => c.charCodeAt(0)),
			44 + slotBytes * i,
		);
	return URL.createObjectURL(new Blob([bytes], { type: "audio/wav" }));
}
export async function sampleFilm() {
	const scenes: FilmScene[] = [];
	for (const [i, subtitle] of coffee.entries()) {
		const result = await fetch(`/studio/coffee-${i}.mp3`);
		if (!result.ok) throw Error("Không tải được giọng mẫu.");
		scenes.push({
			subtitle,
			image: await photo(artwork(i)),
			voice: await voice(await result.blob()),
			imageSource: `Bếp nhà · Minh họa ${i + 1}`,
			voiceSource: `Bếp nhà · eSpeak NG ${i + 1}`,
		});
	}
	return scenes;
}
