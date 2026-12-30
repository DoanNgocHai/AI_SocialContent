export class HttpError extends Error {
	constructor(readonly status: number) {
		super(`HTTP ${status}`);
	}
}

export async function request(
	apiBase: string,
	path: string,
	options: RequestInit = {},
	timeoutMs = 8000,
) {
	const timeout = AbortSignal.timeout(timeoutMs);
	const response = await fetch(`${apiBase.replace(/\/$/, "")}/api/v1/${path}`, {
		...options,
		signal: options.signal
			? AbortSignal.any([options.signal, timeout])
			: timeout,
		cache: "no-store",
		credentials: "include",
	});
	if (!response.ok) throw new HttpError(response.status);
	return response.status === 204 ? undefined : response.json();
}

export function errorStatus(error: unknown) {
	return error instanceof HttpError ? error.status : 0;
}
