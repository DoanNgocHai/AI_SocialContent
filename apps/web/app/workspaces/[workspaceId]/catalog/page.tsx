import { publicApiBase } from "../../../../lib/api-config";
import Link from "next/link";
import { Catalog } from "../../../../features/catalog/catalog";

export const dynamic = "force-dynamic";

export default async function CatalogPage({
	params,
}: {
	params: Promise<{ workspaceId: string }>;
}) {
	const { workspaceId } = await params;
	const apiBase = publicApiBase();
	return (
		<>
			<Link href="/workspaces">Quay lại chọn workspace</Link>
			<h1>Quản lý kênh</h1>
			<Catalog key={workspaceId} apiBase={apiBase} workspaceId={workspaceId} />
		</>
	);
}
