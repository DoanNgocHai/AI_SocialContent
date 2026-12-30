import { notFound } from "next/navigation";
import { Console } from "../../../../features/management/console";
import { publicApiBase } from "../../../../lib/api-config";
export const dynamic = "force-dynamic";
export default async function Page({
	params,
}: {
	params: Promise<{ workspaceId: string; section: string }>;
}) {
	const { workspaceId, section } = await params;
	if (
		![
			"overview",
			"campaigns",
			"calendar",
			"channels",
			"map",
			"review",
			"studio",
			"delivery",
			"operations",
		].includes(section)
	)
		notFound();
	return (
		<Console
			key={workspaceId}
			apiBase={publicApiBase()}
			workspaceId={workspaceId}
			section={section}
		/>
	);
}
