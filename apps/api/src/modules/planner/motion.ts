import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import {
	PayloadTooLargeException,
	ServiceUnavailableException,
	UnprocessableEntityException,
} from "@nestjs/common";
import type { Request } from "express";

const run = promisify(execFile);
let encoding = false;
export function motionKey(
	session: string,
	workspace: string,
	item: string,
	version: number,
	slot: number,
) {
	return ["motion", session, workspace, item, version, slot].join(":");
}

// One transcode at a time per local API process. Never pass filenames or URLs from the client.
export async function normalize(req: Request) {
	if (!req.is("video/mp4")) throw new UnprocessableEntityException();
	const size = Number(req.headers["content-length"]);
	if (!(size > 0 && size <= 15 * 1024 * 1024))
		throw new PayloadTooLargeException();
	if (encoding) throw new ServiceUnavailableException();
	encoding = true;
	let cwd: string | undefined;
	try {
		const chunks: Buffer[] = [];
		let total = 0;
		for await (const chunk of req) {
			total += chunk.length;
			if (total > size) throw Error();
			chunks.push(chunk);
		}
		const bytes = Buffer.concat(chunks);
		if (total !== size || bytes.toString("latin1", 4, 8) !== "ftyp")
			throw Error();
		cwd = await mkdtemp(join(tmpdir(), "ns-motion-"));
		await writeFile(join(cwd, "in.mp4"), bytes);
		const input = [
			"-v",
			"error",
			"-protocol_whitelist",
			"file",
			"-f",
			"mov",
			"-enable_drefs",
			"0",
			"-max_pixels",
			"8500000",
			"-threads",
			"1",
			"-i",
			"in.mp4",
		];
		const { stdout } = await run(
			"ffprobe",
			[
				...input,
				"-select_streams",
				"v:0",
				"-show_entries",
				"stream=codec_name,width,height,duration",
				"-of",
				"json",
			],
			{ cwd, timeout: 4000 },
		);
		const video = JSON.parse(stdout).streams[0];
		const duration = Number(video.duration);
		if (
			video.codec_name !== "h264" ||
			!(
				duration >= 3 &&
				duration <= 10.1 &&
				video.width * video.height <= 8500000 &&
				video.width >= 64 &&
				video.height >= 64 &&
				video.width <= video.height * 4 &&
				video.height <= video.width * 4
			)
		)
			throw Error();
		await run(
			"ffmpeg",
			[
				"-nostdin",
				"-xerror",
				"-filter_threads",
				"1",
				...input,
				"-map",
				"0:v:0",
				"-an",
				"-map_metadata",
				"-1",
				"-map_chapters",
				"-1",
				"-vf",
				"setpts=PTS-STARTPTS,fps=30,scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,setsar=1,format=yuv420p,tpad=stop_mode=clone:stop_duration=10",
				"-frames:v",
				"300",
				"-c:v",
				"libx264",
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
				"-movflags",
				"+faststart",
				"out.mp4",
			],
			{ cwd, timeout: 30000 },
		);
		const check = await run(
			"ffprobe",
			[
				"-v",
				"error",
				"-show_entries",
				"stream=codec_name,width,height,nb_frames,avg_frame_rate",
				"-of",
				"json",
				"out.mp4",
			],
			{ cwd, timeout: 4000 },
		);
		const { streams } = JSON.parse(check.stdout);
		const [out] = streams;
		if (
			streams.length !== 1 ||
			out.codec_name !== "h264" ||
			out.width !== 720 ||
			out.height !== 1280 ||
			Number(out.nb_frames) !== 300 ||
			out.avg_frame_rate !== "30/1"
		)
			throw Error();
		const data = await readFile(join(cwd, "out.mp4"));
		if (!data.length || data.length > 2000000) throw Error();
		return data;
	} catch {
		throw new UnprocessableEntityException();
	} finally {
		encoding = false;
		if (cwd) await rm(cwd, { recursive: true, force: true });
	}
}
