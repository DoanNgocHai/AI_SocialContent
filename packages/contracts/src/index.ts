import { z } from "zod";
export const Health = z.strictObject({
	status: z.enum(["ready", "degraded", "offline"]),
	services: z.record(z.string(), z.boolean()),
});
export const Login = z.strictObject({
	email: z.email().max(254),
	password: z.string().min(1).max(256),
});
export const Session = z.strictObject({
	userId: z.string(),
	workspaceIds: z.array(z.string()),
});
export const Workspace = z.strictObject({
	id: z.string(),
	name: z.string(),
	role: z.enum(["OWNER", "ADMIN", "MANAGER", "CREATOR", "REVIEWER", "ANALYST"]),
});
export const WorkspacePage = z.strictObject({
	items: z.array(Workspace).max(20),
	nextCursor: z.string().min(1).max(128).nullable(),
});
export const ApiError = z.strictObject({
	code: z.string(),
	message: z.string(),
	requestId: z.string(),
	retryable: z.boolean(),
});
export const Probe = z.strictObject({
	sessionId: z.string().min(1),
	workspaceId: z.string().min(1),
});
export type Workspace = z.infer<typeof Workspace>;
