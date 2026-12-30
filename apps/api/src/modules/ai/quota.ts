import { studioInputReserve as inputReserve } from "@ns/contracts";
import type Redis from "ioredis";

// Text-only limits verified on project nextsocial-ai, 2026-12-28.
// Bound the input budget conservatively for short Studio prompts, including schema.
const limits = new Map([
	["gemini:gemini-3.5-flash-lite", { rpm: 15, rpd: 500, tpm: 250000 }],
	["gemini:gemini-3.1-flash-lite", { rpm: 15, rpd: 500, tpm: 250000 }],
	["gemini:gemini-3.8-flash", { rpm: 5, rpd: 20, tpm: 250000 }],
	["gemini:gemini-3.6-flash", { rpm: 5, rpd: 20, tpm: 250000 }],
	["gemini:gemini-helium", { rpm: 5, rpd: 20, tpm: 250000 }],
	["gemini:gemini-4-hydrogen", { rpm: 5, rpd: 20, tpm: 250000 }],
]);
const pacific = new Intl.DateTimeFormat("sv-SE", {
	timeZone: "America/Los_Angeles",
});
export function modelWindow(
	workspace: string,
	model: string,
	now = Date.now(),
) {
	const cap = limits.get(model);
	if (!cap) return;
	const prefix = `studio:free:${workspace}:${model}`;
	return {
		...cap,
		model,
		minute: `${prefix}:minute`,
		day: `${prefix}:${pacific.format(now)}`,
		pause: `${prefix}:pause`,
	};
}
export async function modelUsage(
	redis: Redis,
	workspace: string,
	models: string[],
) {
	const now = Date.now();
	const windows = models.flatMap((id) => modelWindow(workspace, id, now) ?? []);
	return Promise.all(
		windows.map(async ({ model, rpm, tpm, rpd, minute, day, pause }) => {
			const [recent, count, ttl] = await Promise.all([
				redis.zcount(minute, `(${now - 60000}`, "+inf"),
				redis.get(day),
				redis.ttl(pause),
			]);
			return {
				model,
				rpm,
				tpm,
				rpd,
				recent,
				used: Number(count),
				reserved: recent * inputReserve,
				paused: ttl > 0,
			};
		}),
	);
}

// One slot per local invocation. Errors after dispatch count toward the CPU limit.
const reserve = `
local old=redis.call('hget',KEYS[1],'hash')
if old then
 if old~=ARGV[1] then return 'CONFLICT' end
 return redis.call('hget',KEYS[1],'reply') or 'BUSY'
end
if tonumber(redis.call('get',KEYS[2]) or 0)>=tonumber(ARGV[2]) then return 'WAITING_QUOTA' end
if #KEYS==6 then
 redis.call('zremrangebyscore',KEYS[4],'-inf',tonumber(ARGV[3])-60000)
 local recent=redis.call('zcard',KEYS[4])
 if redis.call('exists',KEYS[6])==1 or recent>=tonumber(ARGV[4]) or (recent+1)*tonumber(ARGV[5])>tonumber(ARGV[6]) or tonumber(redis.call('get',KEYS[5]) or 0)>=tonumber(ARGV[7]) then return 'WAITING_QUOTA' end
end
if not redis.call('set',KEYS[3],KEYS[1],'NX','EX',180) then return 'BUSY' end
if #KEYS==6 then
 redis.call('zadd',KEYS[4],ARGV[3],KEYS[1])
 redis.call('expire',KEYS[4],65)
 redis.call('incr',KEYS[5])
 redis.call('expire',KEYS[5],172800)
end
redis.call('incr',KEYS[2])
redis.call('expire',KEYS[2],7200)
redis.call('hset',KEYS[1],'hash',ARGV[1])
redis.call('expire',KEYS[1],900)
return 'GO'`;
const finish = `
if redis.call('get',KEYS[2])~=KEYS[1] then return 0 end
redis.call('hset',KEYS[1],'reply',ARGV[1])
redis.call('del',KEYS[2])
redis.call('incrby',KEYS[3],ARGV[2])
redis.call('expire',KEYS[3],7200)
return 1`;
export async function usage(redis: Redis, workspace: string) {
	const bucket = `studio:count:${workspace}:${Math.floor(Date.now() / 3600000)}`;
	const [used, tokens] = await redis.mget(bucket, `${bucket}:tokens`);
	return {
		used: Number(used),
		tokens: Number(tokens),
		limit: Number(process.env.STUDIO_AI_LIMIT ?? 0),
	};
}
export function slots(
	redis: Redis,
	workspace: string,
	user: string,
	id: string,
	device: string,
) {
	const key = `studio:${JSON.stringify([workspace, user, id])}`;
	const bucket = `studio:count:${workspace}:${Math.floor(Date.now() / 3600000)}`;
	const lock = `studio:running:${device}`;
	return {
		replay: async (hash: string) => {
			const [old, reply] = await redis.hmget(key, "hash", "reply");
			return old === hash ? (reply ?? "BUSY") : "CONFLICT";
		},
		reserve: (hash: string, limit: number, model?: string) => {
			const now = Date.now();
			const cap = model && modelWindow(workspace, model, now);
			if (model?.startsWith("gemini:") && !cap)
				return Promise.resolve("WAITING_QUOTA");
			return (
				cap
					? redis.eval(
							reserve,
							6,
							key,
							bucket,
							lock,
							cap.minute,
							cap.day,
							cap.pause,
							hash,
							limit,
							now,
							cap.rpm,
							inputReserve,
							cap.tpm,
							cap.rpd,
						)
					: redis.eval(reserve, 3, key, bucket, lock, hash, limit)
			) as Promise<string>;
		},
		finish: (reply: string, tokens = 0) =>
			redis.eval(
				finish,
				3,
				key,
				lock,
				`${bucket}:tokens`,
				reply,
				Number.isSafeInteger(tokens) && tokens > 0 ? tokens : 0,
			),
	};
}
export function allowed(
	enabled: boolean,
	price: number | undefined,
	limit: number,
) {
	return (
		enabled &&
		price === 0 &&
		Number.isSafeInteger(limit) &&
		limit >= 0 &&
		limit <= 1000
	);
}
