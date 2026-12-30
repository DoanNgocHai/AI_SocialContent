import { SkillManager } from "../../../../features/ai/skill-manager";
import { publicApiBase } from "../../../../lib/api-config";
export const dynamic = "force-dynamic";
export default async function Page({
	params,
}: {
	params: Promise<{ workspaceId: string }>;
}) {
	const { workspaceId } = await params;
	return (
		<SkillManager
			key={workspaceId}
			workspaceId={workspaceId}
			apiBase={publicApiBase()}
		/>
	);
}
