import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { checksum, type database, sceneDigest } from "@ns/database";
import { UnrecoverableError } from "bullmq";

const run = promisify(execFile);
type Db = ReturnType<typeof database>;
type Revision = { workspaceId: string; itemId: string; version: number };
const recipe = "portrait-v1";
const args = ["-nostdin", "-loglevel", "error", "-filter_threads", "1", "-y"];

function wrap(text: string) {
	const words = text.split(/\s+/u);
	const lines: string[] = [];
	let line = "";
	for (const w of words) {
		for (const word of w.match(/.{1,22}/gu) ?? []) {
			if (line && Array.from(`${line} ${word}`).length > 22) {
				lines.push(line);
				line = "";
			}
			line = line ? `${line} ${word}` : word;
		}
	}
	if (line) lines.push(line);
	return lines.join("\n");
}

async function verify(
	cwd: string,
	file: string,
	seconds: number,
	voice: boolean,
) {
	const { stdout } = await run(
		"ffprobe",
		["-v", "error", "-show_streams", "-show_format", "-of", "json", file],
		{ cwd, timeout: 4000 },
	);
	const { streams, format } = JSON.parse(stdout);
	const [video, audio] = streams;
	if (
		streams.length !== (voice ? 2 : 1) ||
		video.codec_name !== "h264" ||
		video.width !== 720 ||
		video.height !== 1280 ||
		video.pix_fmt !== "yuv420p" ||
		Number(video.nb_frames) !== seconds * 30 ||
		video.avg_frame_rate !== "30/1" ||
		!(Math.abs(Number(format.duration) - seconds) <= 1 / 30) ||
		!(Number(format.size) <= seconds * 240000) ||
		(voice &&
			(audio.codec_name !== "aac" ||
				!(Math.abs(Number(audio.duration) - seconds) <= 1 / 30)))
	)
		throw Error("INVALID_FILM");
}

async function draw(
	cwd: string,
	n: number,
	image: Uint8Array,
	subtitle: string,
	motion: Uint8Array | null,
) {
	const path = `part${n}.mp4`;
	if (motion) await writeFile(join(cwd, "motion.mp4"), motion);
	else await writeFile(join(cwd, "still.jpg"), image);
	await writeFile(join(cwd, "subtitle.txt"), wrap(subtitle.normalize("NFC")));
	const filter = [
		...(motion
			? []
			: [
					"scale=1440:2560",
					"zoompan=z='1+on*0.00022':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=300:s=720x1280:fps=30",
				]),
		"setsar=1",
		"format=yuv420p",
		"drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf:textfile=subtitle.txt:expansion=none:fontcolor=white:fontsize=27:line_spacing=9:x=(w-text_w)/2:y=h-168-text_h:box=1:boxcolor=0x101420@0.84:boxborderw=22",
		"fade=t=in:d=0.22",
		"fade=t=out:st=9.78:d=0.22",
	].join(",");
	await run(
		"ffmpeg",
		[
			...args,
			...(motion
				? [
						"-f",
						"mov",
						"-protocol_whitelist",
						"file",
						"-threads",
						"1",
						"-i",
						"motion.mp4",
					]
				: [
						"-f",
						"image2",
						"-pattern_type",
						"none",
						"-c:v",
						"mjpeg",
						"-max_pixels",
						// FFmpeg aligns a 720-pixel JPEG row to 768 pixels when decoding.
						String(768 * 1280),
						"-threads",
						"1",
						"-i",
						"still.jpg",
					]),
			"-vf",
			filter,
			"-frames:v",
			"300",
			"-an",
			"-c:v",
			"libx264",
			"-threads",
			"2",
			"-preset",
			"veryfast",
			"-crf",
			"22",
			"-maxrate",
			"1350k",
			"-bufsize",
			"1800k",
			"-g",
			"60",
			"-video_track_timescale",
			"90000",
			path,
		],
		{ cwd, timeout: 18000 },
	);
	await verify(cwd, path, 10, false);
	return readFile(join(cwd, path));
}

export async function renderFilm(
	db: Db,
	target: Revision,
	keys: string[],
	allowed: () => Promise<unknown>,
) {
	if (keys.length !== 6) throw new UnrecoverableError("RENDER_FAILED");
	const cwd = await mkdtemp(join(tmpdir(), "ns-scenes-"));
	try {
		const { stdout } = await run("ffmpeg", ["-version"], {
			cwd,
			timeout: 3000,
		});
		const renderer = `${recipe} ${stdout.split("\n")[0]}`;
		const voice = Buffer.alloc(6 * 320000);
		const files: string[] = [];
		const failed: number[] = [];
		for (const [n, digest] of keys.entries()) {
			if (!(await allowed())) throw new UnrecoverableError("CHECK_ACCESS");
			const key = {
				workspaceId: target.workspaceId,
				itemId: target.itemId,
				digest,
			};
			const where = { workspaceId_itemId_digest: key };
			const row = await db.storyScene.findUnique({ where });
			if (!row?.grantedBy || sceneDigest(row) !== digest) {
				failed.push(n + 1);
				continue;
			}
			voice.set(row.voice, n * 320000);
			const path = `part${n}.mp4`;
			files.push(`file '${path}'`);
			if (
				row.renderer === renderer &&
				row.clip &&
				checksum(row.clip) === row.clipHash
			) {
				await writeFile(join(cwd, path), row.clip);
				continue;
			}
			// A single bad scene must not prevent other checkpoints from being saved.
			try {
				const clip = await draw(cwd, n, row.image, row.subtitle, row.motion);
				await db.storyScene.update({
					where,
					data: { clip, clipHash: checksum(clip), renderer },
				});
			} catch {
				failed.push(n + 1);
			}
		}
		if (failed.length) throw Error(`SCENE_RENDER_FAILED:${failed.join(",")}`);
		await writeFile(join(cwd, "list.txt"), `${files.join("\n")}\n`);
		await writeFile(join(cwd, "voice.raw"), voice);
		await run(
			"ffmpeg",
			[
				...args,
				"-f",
				"concat",
				"-safe",
				"1",
				"-i",
				"list.txt",
				"-f",
				"s16le",
				"-ar",
				"16000",
				"-ac",
				"1",
				"-i",
				"voice.raw",
				"-map",
				"0:v",
				"-map",
				"1:a",
				"-c:v",
				"copy",
				"-c:a",
				"aac",
				"-ar",
				"48000",
				"-b:a",
				"96k",
				"-movflags",
				"+faststart",
				"output.mp4",
			],
			{ cwd, timeout: 18000 },
		);
		await verify(cwd, "output.mp4", 60, true);
		return readFile(join(cwd, "output.mp4"));
	} finally {
		await rm(cwd, { recursive: true, force: true });
	}
}
