import { publicApiBase } from "../../lib/api-config";
import { WorkspaceAccount } from "../../features/workspaces/workspace-account";

export const dynamic = "force-dynamic";

export default function WorkspacesPage() {
	const apiBase = publicApiBase();
	return (
		<>
			<h1>Workspace</h1>
			<WorkspaceAccount apiBase={apiBase} />
		</>
	);
}
