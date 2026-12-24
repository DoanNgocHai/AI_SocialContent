import { Worker, UnrecoverableError } from "bullmq";
import { Probe } from "@ns/contracts";
import { settings, database, membership } from "@ns/database";
const env = settings.parse(process.env);
const db = database();
const worker = new Worker(
	"ns-p1",
	async (job) => {
		const payload = Probe.safeParse(job.data);
		if (job.name !== "owner-check" || !payload.success)
			throw new UnrecoverableError("INVALID_JOB");
		const { sessionId, workspaceId } = payload.data;
		const member = await membership(db, sessionId, workspaceId).catch(() => {
			throw Error("DB_UNAVAILABLE");
		});
		if (member?.role !== "OWNER") throw new UnrecoverableError("FORBIDDEN");
		return { ok: true };
	},
	{ connection: { url: env.REDIS_URL }, concurrency: env.WORKER_CONCURRENCY },
);
worker.on("ready", () => console.log("Worker ready"));
worker.on("error", () => console.error("Worker unavailable"));
worker.on("failed", (job) =>
	console.warn(JSON.stringify({ jobId: job?.id, status: "failed" })),
);
async function close() {
	await worker.close();
	await db.$disconnect();
}
process.once("SIGTERM", close);
process.once("SIGINT", close);
