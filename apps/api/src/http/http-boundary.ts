import { randomUUID } from "node:crypto";
import {
	type ArgumentsHost,
	Catch,
	type ExceptionFilter,
	HttpException,
	Logger,
} from "@nestjs/common";
import { ApiError } from "@ns/contracts";
import type { NextFunction, Request, Response } from "express";

export function requestContext(
	req: Request,
	res: Response,
	next: NextFunction,
) {
	const requestId = randomUUID();
	res.set({ "X-Request-Id": requestId, "Cache-Control": "no-store" });
	res.on("finish", () =>
		Logger.log(
			JSON.stringify({ requestId, method: req.method, status: res.statusCode }),
		),
	);
	next();
}
const codes: Record<number, string> = {
	400: "BAD_REQUEST",
	401: "UNAUTHORIZED",
	402: "VOICE_PAYMENT_REQUIRED",
	403: "FORBIDDEN",
	404: "NOT_FOUND",
	409: "CONFLICT",
	413: "TOO_LARGE",
	422: "INVALID_INPUT",
	429: "RATE_LIMIT",
	503: "UNAVAILABLE",
};

@Catch()
export class ApiErrorFilter implements ExceptionFilter {
	catch(err: unknown, host: ArgumentsHost) {
		const res = host.switchToHttp().getResponse<Response>();
		const status = err instanceof HttpException ? err.getStatus() : 500;
		const code = codes[status] ?? "INTERNAL";
		res.status(status).json(
			ApiError.parse({
				code,
				message: code,
				requestId: String(res.getHeader("X-Request-Id") ?? randomUUID()),
				retryable: status >= 500 || status === 429,
			}),
		);
	}
}
