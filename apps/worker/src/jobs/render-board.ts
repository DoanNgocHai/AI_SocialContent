import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import {
	appendFile,
	mkdtemp,
	readFile,
	rm,
	stat,
	writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import {
	BoardRenderJob,
	BoardView,
	maxBoardMs,
	sequenceManifest,
} from "@ns/contracts";
import { type database, membership } from "@ns/database";
import { type Job, UnrecoverableError } from "bullmq";

const run = promisify(execFile);
type Db = ReturnType<typeof database>;
function invalid(): never {
	throw new UnrecoverableError("INVALID_BOARD");
}
async function authorize(db: Db, data: BoardRenderJob) {
	const { workspaceId, itemId, itemVersion, revision, sessionId } = data;
	const member = await membership(db, sessionId, workspaceId);
	if (
		!member ||
		!["OWNER", "ADMIN", "MANAGER", "CREATOR"].includes(member.role)
	)
		invalid();
	const grants = ["OWNER", "ADMIN"].includes(member.role)
		? undefined
		: { some: { membershipId: member.membershipId, revokedAt: null } };
	const latest = await db.boardRevision.findFirst({
		where: {
			workspaceId,
			itemId,
			item: { version: itemVersion, channel: { workspaceId, grants } },
		},
		orderBy: { revision: "desc" },
		select: { revision: true },
	});
	if (latest?.revision !== revision) invalid();
}
function check(bytes: Uint8Array | undefined, hash: string) {
	if (!bytes || createHash("sha256").update(bytes).digest("hex") !== hash)
		invalid();
	return bytes;
}
// The MP4 muxer enables a lone subtitle track even with -disposition:s 0.
// Only edit our own faststart MP4, preserving offsets, cues and the other tracks.
function* boxes(data: Buffer, type: string) {
	for (let offset = 0; offset + 8 <= data.length; ) {
		const size = data.readUInt32BE(offset);
		if (size < 8 || offset + size > data.length) invalid();
		if (data.toString("latin1", offset + 4, offset + 8) === type)
			yield data.subarray(offset + 8, offset + size);
		offset += size;
	}
}
function makeCaptionsOptional(data: Buffer) {
	for (const movie of boxes(data, "moov")) {
		for (const track of boxes(movie, "trak")) {
			const media = boxes(track, "mdia").next().value;
			const handler = media && boxes(media, "hdlr").next().value;
			if (
				!handler ||
				!["sbtl", "text", "subt"].includes(handler.toString("latin1", 8, 12))
			)
				continue;
			const header = boxes(track, "tkhd").next().value;
			if (!header || header.length < 4) invalid();
			header[3] = header.readUInt8(3) & ~1;
			return;
		}
	}
	invalid();
}
const stamp = (ms: number) =>
	new Date(ms).toISOString().slice(11, 23).replace(".", ",");
const frame = (ms: number) => Math.round((ms * 30) / 1000);
export async function renderBoard(db: Db, job: Job) {
	const parsed = BoardRenderJob.safeParse(job.data);
	if (job.name !== "render-board" || !parsed.success) invalid();
	const data = parsed.data;
	const { workspaceId, itemId, revision, itemVersion } = data;
	const scope = { workspaceId, itemId };
	const target = { ...scope, revision, itemVersion };
	await authorize(db, data);
	if (await db.boardExport.count({ where: target })) return;
	const row = await db.boardRevision.findFirstOrThrow({
		where: { ...scope, revision },
	});
	const plan = BoardView.parse({ board: row.content, revision }).board
		?.sequence;
	const manifest = plan && sequenceManifest(plan, target);
	if (!manifest || manifest.durationMs > maxBoardMs) invalid();
	const cwd = await mkdtemp(join(tmpdir(), "ns-board-"));
	const file = (name: string) => join(cwd, name);
	const ff = async (args: string[]) =>
		run(
			"ffmpeg",
			[
				"-v",
				"error",
				"-nostdin",
				"-xerror",
				"-y",
				"-filter_threads",
				"1",
				...args,
			],
			{ cwd, timeout: 120000 },
		);
	try {
		// Build one PCM timeline and load the offline aligner once for the whole board.
		for (const { voiceDigest, durationMs } of manifest.shots) {
			await authorize(db, data);
			const pcm = Buffer.alloc(durationMs * 32);
			if (voiceDigest) {
				const voice = await db.boardVoice.findFirst({
					where: { ...scope, digest: voiceDigest },
				});
				const bytes = check(voice?.original, voiceDigest);
				if (Math.ceil(bytes.length / 32) !== durationMs) invalid();
				pcm.set(bytes);
			}
			await appendFile(file("audio.raw"), pcm);
		}
		const cues = manifest.shots.map(
			({ ordinal, startMs, durationMs, narration, voiceDigest }) => ({
				ordinal,
				startMs,
				durationMs,
				narration,
				voiced: Boolean(voiceDigest),
			}),
		);
		await writeFile(file("cues.json"), JSON.stringify(cues));
		let burned = false;
		try {
			const script = join(__dirname, "../../../../scripts/word-subtitles.py");
			const { stdout } = await run("python3.11", ["-I", script, "--board"], {
				cwd,
				timeout: 300000,
			});
			burned = stdout.trim() === "READY";
		} catch {
			console.warn(
				"Offline captions unavailable, keeping the Vietnamese subtitle track",
			);
		}
		const subtitles: string[] = [];
		for (const shot of manifest.shots) {
			await authorize(db, data);
			const {
				imageDigest,
				clipDigest,
				startMs,
				durationMs,
				narration,
				ordinal,
			} = shot;
			const end = startMs + durationMs;
			const image = await db.boardImage.findFirst({
				where: { ...scope, digest: imageDigest },
			});
			const still = check(image?.original, imageDigest);
			const input = [
				"-protocol_whitelist",
				"file",
				"-threads",
				"1",
				"-max_pixels",
				"16777216",
			];
			if (clipDigest) {
				const clip = await db.boardClip.findFirst({
					where: { ...scope, digest: clipDigest },
				});
				await writeFile(file("source.mp4"), check(clip?.original, clipDigest));
				input.push("-f", "mov", "-enable_drefs", "0", "-i", "source.mp4");
			} else {
				await writeFile(file("still"), still);
				const codec = {
					"image/jpeg": "mjpeg",
					"image/png": "png",
					"image/webp": "webp",
				}[image?.mime ?? ""];
				if (!codec) invalid();
				input.push(
					"-f",
					"image2",
					"-pattern_type",
					"none",
					"-framerate",
					"30",
					"-c:v",
					codec,
					"-i",
					"still",
				);
			}
			const frames = frame(end) - frame(startMs);
			// Round cumulative boundaries so the last frame stays aligned with the PCM track.
			await ff([
				...input,
				"-an",
				"-vf",
				// Respect source timestamps before converting the elementary stream to 30 fps.
				(clipDigest ? "setpts=PTS-STARTPTS,fps=30," : "") +
					"scale=720:1280:force_original_aspect_ratio=decrease,pad=720:1280:(ow-iw)/2:(oh-ih)/2,setsar=1,format=yuv420p,tpad=stop_mode=clone:stop_duration=121" +
					(burned ? ",ass=shot-" + ordinal + ".ass" : ""),
				"-frames:v",
				String(frames),
				"-c:v",
				"libx264",
				"-bf",
				"0",
				"-threads",
				"2",
				"-preset",
				"veryfast",
				"-crf",
				"21",
				"-maxrate",
				"1250k",
				"-bufsize",
				"1500k",
				"-f",
				"h264",
				"part.h264",
			]);
			await appendFile(file("video.h264"), await readFile(file("part.h264")));
			const text = narration.replace(/\s+/gu, " ").replace(/[<>{}]/gu, "");
			subtitles.push(
				ordinal +
					"\n" +
					stamp(startMs) +
					" --> " +
					stamp(end) +
					"\n" +
					text +
					"\n\n",
			);
			await job.updateProgress(
				Math.floor((ordinal * 95) / manifest.shots.length),
			);
		}
		await writeFile(file("captions.srt"), subtitles.join(""));
		await ff([
			"-r",
			"30",
			"-f",
			"h264",
			"-i",
			"video.h264",
			"-f",
			"s16le",
			"-ar",
			"16000",
			"-ac",
			"1",
			"-i",
			"audio.raw",
			"-f",
			"srt",
			"-i",
			"captions.srt",
			"-map",
			"0:v",
			"-map",
			"1:a",
			"-map",
			"2:s",
			"-c:v",
			"copy",
			"-c:a",
			"aac",
			"-b:a",
			"64k",
			"-c:s",
			"mov_text",
			"-disposition:s:0",
			burned ? "0" : "default",
			"-metadata:s:s:0",
			"language=vie",
			"-movflags",
			"+faststart",
			"out.mp4",
		]);
		if (burned) {
			const data = await readFile(file("out.mp4"));
			makeCaptionsOptional(data);
			await writeFile(file("out.mp4"), data);
		}
		const { stdout } = await run(
			"ffprobe",
			[
				"-v",
				"error",
				"-show_streams",
				"-show_format",
				"-of",
				"json",
				"out.mp4",
			],
			{ cwd, timeout: 10000 },
		);
		const { streams, format } = JSON.parse(stdout);
		const [v, a, s] = streams;
		if (
			v?.codec_name !== "h264" ||
			v.width !== 720 ||
			v.height !== 1280 ||
			Number(v.nb_frames) !== frame(manifest.durationMs) ||
			a?.codec_name !== "aac" ||
			s?.codec_name !== "mov_text" ||
			(burned && s.disposition?.default !== 0) ||
			![format, v, a, s].every(
				(x) => Math.abs(Number(x.duration) * 1000 - manifest.durationMs) <= 40,
			) ||
			(await stat(file("out.mp4"))).size > 128 * 1024 * 1024
		)
			invalid();
		await authorize(db, data);
		await db.boardExport.createMany({
			data: [{ ...target, file: await readFile(file("out.mp4")) }],
			skipDuplicates: true,
		});
	} finally {
		await rm(cwd, { recursive: true, force: true });
	}
}
