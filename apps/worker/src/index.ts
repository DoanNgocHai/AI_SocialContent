import { database, settings } from "@ns/database";
import { Worker } from "bullmq";
import { ownerCheck } from "./jobs/owner-check.js";
import { renderBoard } from "./jobs/render-board.js";
import { renderVideo } from "./jobs/render-video.js";
import { startScheduler } from "./jobs/scheduler.js";

const env = settings.parse(process.env);
const db = database();
const stopScheduler = startScheduler(db);
const worker = new Worker("ns-p1", (job) => ownerCheck(db, job), {
	connection: { url: env.REDIS_URL },
	concurrency: env.WORKER_CONCURRENCY,
});
const videoWorker = new Worker("ns-video", (job) => renderVideo(db, job), {
	connection: { url: env.REDIS_URL },
	concurrency: 1,
});
const boardWorker = new Worker("ns-board", (job) => renderBoard(db, job), {
	connection: { url: env.REDIS_URL },
	concurrency: 1,
});
boardWorker.on("error", () => console.error("Board worker unavailable"));
boardWorker.on("failed", (job) => console.warn("Board export failed", job?.id));
videoWorker.on("error", () => console.error("Video worker unavailable"));
worker.on("ready", () => console.log("Worker ready"));
worker.on("error", () => console.error("Worker unavailable"));
worker.on("failed", (job) =>
	console.warn(JSON.stringify({ jobId: job?.id, status: "failed" })),
);
async function close() {
	await Promise.all([
		worker.close(),
		boardWorker.close(),
		videoWorker.close(),
		stopScheduler(),
	]);
	await db.$disconnect();
}
process.once("SIGTERM", close);
process.once("SIGINT", close);
