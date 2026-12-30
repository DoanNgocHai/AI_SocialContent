import type { ConsentOutcome, SimulatedConnection } from "@ns/contracts";

interface SimulatedConnector {
	consent(
		outcome: ConsentOutcome,
	): Pick<SimulatedConnection, "status" | "scopes">;
}

function adapter(): SimulatedConnector {
	return {
		consent(outcome) {
			switch (outcome) {
				case "success":
					return {
						status: "CONNECTED",
						scopes: ["channels:read", "videos:publish"],
					};
				case "expired":
					return { status: "EXPIRED", scopes: [] };
				case "denied":
					return { status: "DISCONNECTED", scopes: [] };
			}
		},
	};
}

export const connectors = {
	facebook: adapter(),
	tiktok: adapter(),
	youtube: adapter(),
} satisfies Record<SimulatedConnection["provider"], SimulatedConnector>;
