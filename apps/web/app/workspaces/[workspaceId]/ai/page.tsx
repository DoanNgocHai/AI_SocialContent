import { ProviderCenter } from "../../../../features/ai/provider-center";
import { publicApiBase } from "../../../../lib/api-config";
export const dynamic = "force-dynamic";
export default async function Page({
	params,
}: {
	params: Promise<{ workspaceId: string }>;
}) {
	const { workspaceId } = await params;
	return (
		<ProviderCenter
			key={workspaceId}
			workspaceId={workspaceId}
			apiBase={publicApiBase()}
		/>
	);
}
