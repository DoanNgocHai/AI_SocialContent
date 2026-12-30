import Link from "next/link";
import { Planner } from "../../../../features/planner/planner";
import { publicApiBase } from "../../../../lib/api-config";
export const dynamic = "force-dynamic";
export default async function PlannerPage({
	params,
}: {
	params: Promise<{ workspaceId: string }>;
}) {
	const { workspaceId } = await params;
	return (
		<>
			<Link href="/workspaces">Quay lại workspace</Link>
			<h1>Nội dung và lịch</h1>
			<Planner
				key={workspaceId}
				apiBase={publicApiBase()}
				workspaceId={workspaceId}
			/>
		</>
	);
}
