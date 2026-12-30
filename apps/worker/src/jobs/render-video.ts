import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { storyboard, VideoJob } from "@ns/contracts";
import { approvedVideo, type database } from "@ns/database";
import { type Job, UnrecoverableError } from "bullmq";

import { renderFilm } from "./render-film.js";

const run = promisify(execFile);

export async function renderVideo(db: ReturnType<typeof database>, job: Job) {
	const target = VideoJob.parse(job.data);
	const source = await approvedVideo(db, target);
	if (!source) throw new UnrecoverableError("REVISION_UNAVAILABLE");
	const bytes = source.revision.sceneKeys.length
		? await renderFilm(db, target, source.revision.sceneKeys, () =>
				approvedVideo(db, target),
			)
		: await renderText(source.revision.text);
	if (!(await approvedVideo(db, target)))
		throw new UnrecoverableError("REVISION_UNAVAILABLE");
	return { video: bytes.toString("base64") };
}

export async function renderText(text: string) {
	const scenes = storyboard(text);
	if (!scenes.length || scenes.length > 30)
		throw new UnrecoverableError("SCENE_LIMIT");
	const cwd = await mkdtemp(join(tmpdir(), "ns-video-"));
	try {
		const layers: string[] = [];
		for (const [i, scene] of scenes.entries()) {
			const file = `scene-${i}.txt`;
			await writeFile(join(cwd, file), scene.text);
			layers.push(
				`drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf:textfile=${file}:expansion=none:fontcolor=white:fontsize=26:line_spacing=12:x=(w-text_w)/2:y=(h-text_h)/2:enable='gte(t,${i * 4})*lt(t,${(i + 1) * 4})'`,
			);
		}
		const seconds = scenes.length * 4;
		await run(
			"ffmpeg",
			[
				"-nostdin",
				"-loglevel",
				"error",
				"-f",
				"lavfi",
				"-i",
				`color=c=0x173447:size=540x960:rate=24:duration=${seconds}`,
				"-vf",
				layers.join(","),
				"-an",
				"-c:v",
				"libx264",
				"-threads",
				"2",
				"-preset",
				"veryfast",
				"-pix_fmt",
				"yuv420p",
				"-movflags",
				"+faststart",
				"output.mp4",
			],
			{ cwd, timeout: 120000 },
		);
		const probe = await run(
			"ffprobe",
			[
				"-v",
				"error",
				"-show_streams",
				"-show_format",
				"-of",
				"json",
				"output.mp4",
			],
			{ cwd, timeout: 8000 },
		);
		const { streams, format } = JSON.parse(probe.stdout);
		if (
			streams.length !== 1 ||
			streams[0].codec_name !== "h264" ||
			streams[0].width !== 540 ||
			streams[0].height !== 960 ||
			Math.abs(Number(format.duration) - seconds) > 0.05 ||
			Number(format.size) > 4_000_000
		)
			throw Error("INVALID_OUTPUT");
		return await readFile(join(cwd, "output.mp4"));
	} finally {
		await rm(cwd, { recursive: true, force: true });
	}
}
