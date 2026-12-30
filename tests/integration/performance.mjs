import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright-core";

const dir = ".local/tep-test/muop-rig/";
const text =
	"Xin chào các bạn, mình là Mướp đây! Bạn có biết vì sao bên ngoài cốc nước đá lại có những giọt nước nhỏ không? Nước có thấm qua thành cốc không, hay nó đến từ không khí? Cùng mình khám phá nhé!";
const browser = await chromium.launch({ channel: "chrome" });
try {
	const page = await browser.newPage();
	page.setDefaultTimeout(12000);
	page.on("pageerror", (e) => console.error(e.message));
	await page.goto(pathToFileURL(dir + "shared.html").href);
	const panel = page.getByRole("region", { name: "Bộ xương Mướp" });
	await panel.getByText(/Khẩu hình và xuất/).click();
	await panel.getByLabel("Lời nhân vật").fill(text);
	assert.match(
		await panel
			.getByLabel("Động tác của khung")
			.locator("option")
			.first()
			.textContent(),
		/Vẫy tay/,
	);
	await panel.getByLabel(/Bản thu cục bộ/).setInputFiles(dir + "voice.wav");
	const audio = panel.locator("audio");
	await audio.evaluate((a) => a.play());
	await page.waitForTimeout(500);
	await audio.evaluate((a) => a.pause());
	const review = panel.getByText("Duyệt khẩu hình và động tác", {
		exact: true,
	});
	const encode = panel.getByText(/Xuất MP4 có giọng/);
	assert.ok(await encode.isDisabled());
	await review.click();
	await panel.getByLabel(/Trễ khẩu hình/).press("ArrowRight");
	await review.waitFor();
	assert.ok(await encode.isDisabled());
	await panel.getByLabel(/Trễ khẩu hình/).press("ArrowLeft");
	await review.click();
	await encode.click();
	await panel.getByText("Dừng xử lý").click();
	await panel.getByText("Đã dừng.", { exact: true }).waitFor();
	await encode.click();
	const link = panel.getByText("Tải MP4 có giọng");
	try {
		await link.waitFor({ timeout: 90000 });
	} catch (e) {
		console.error(await panel.getByRole("status").allTextContents());
		throw e;
	}
	const output = dir + "muop-vi.mp4";
	const download = page.waitForEvent("download");
	await link.click();
	await (await download).saveAs(output);
	const info = JSON.parse(
		execFileSync("ffprobe", [
			"-v",
			"error",
			"-show_entries",
			"stream=codec_name,width,height,duration,nb_frames,start_time",
			"-of",
			"json",
			output,
		]),
	).streams;
	console.log(info);
	assert.equal(info.length, 2);
	const video = info.find((s) => s.codec_name === "h264"),
		sound = info.find((s) => ["aac", "opus"].includes(s.codec_name));
	assert.equal(video.nb_frames, "300");
	assert.equal(video.width, 720);
	assert.equal(video.height, 1280);
	assert.ok(
		Math.abs(+video.duration - 10) < 0.04 &&
			Math.abs(+sound.duration - 10) < 0.07,
	);
	const pcm = (file) =>
		execFileSync("ffmpeg", [
			"-v",
			"error",
			"-i",
			file,
			"-ar",
			"16000",
			"-ac",
			"1",
			"-f",
			"s16le",
			"pipe:1",
		]);
	const envelope = (file) => {
		const b = pcm(file);
		return Array.from({ length: 1000 }, (_, i) => {
			let sum = 0;
			for (let k = i * 320; k < Math.min(b.length, (i + 1) * 320); k += 2)
				sum += Math.abs(b.readInt16LE(k));
			return Math.sqrt(sum);
		});
	};
	const x = envelope(dir + "voice.wav"),
		y = envelope(output);
	const scores = Array.from({ length: 41 }, (_, i) => [
		i - 20,
		x.reduce((s, v, k) => s + v * (y[k + i - 20] ?? 0), 0),
	]);
	scores.sort((a, b) => b[1] - a[1]);
	assert.ok(scores[0][1] > 0);
	console.log("Audio offset ms", scores[0][0] * 10);
	assert.ok(Math.abs(scores[0][0]) <= 4);
	console.log(
		"PASS playback, review invalidation, abort, retry, MP4 and Vietnamese voice timing",
	);
} finally {
	await browser.close();
}
