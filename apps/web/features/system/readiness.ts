import { Health } from "@ns/contracts";

export async function readiness(): Promise<ReturnType<typeof Health.parse>> {
	try {
		const response = await fetch(
			`${process.env.API_BASE_URL ?? "http://localhost:4000"}/api/v1/ready`,
			{ cache: "no-store", signal: AbortSignal.timeout(4500) },
		);
		if (response.status === 200 || response.status === 503) {
			const result = Health.parse(await response.json());
			const { postgres, redis } = result.services;
			if (
				typeof postgres === "boolean" &&
				typeof redis === "boolean" &&
				((response.status === 200 &&
					result.status === "ready" &&
					postgres &&
					redis) ||
					(response.status === 503 &&
						result.status === "degraded" &&
						(!postgres || !redis)))
			)
				return result;
		}
	} catch {}
	return { status: "offline", services: {} };
}
