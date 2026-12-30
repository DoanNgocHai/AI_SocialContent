import { UnrecoverableError, type Job } from "bullmq";
import { Probe } from "@ns/contracts";
import { membership, type database } from "@ns/database";

export async function ownerCheck(db: ReturnType<typeof database>, job: Job) {
	const payload = Probe.safeParse(job.data);
	if (job.name !== "owner-check" || !payload.success)
		throw new UnrecoverableError("INVALID_JOB");
	const { sessionId, workspaceId } = payload.data;
	const member = await membership(db, sessionId, workspaceId).catch(() => {
		throw Error("DB_UNAVAILABLE");
	});
	if (member?.role !== "OWNER") throw new UnrecoverableError("FORBIDDEN");
	return { ok: true };
}
