"use client";
import { useEffect, useState } from "react";
import { Workspace } from "@ns/contracts";
import { request } from "../../lib/api";
import { categories, type Resource } from "./catalog-model";
import { ResourceList } from "./resource-list";
export function Catalog({
	apiBase,
	workspaceId,
}: {
	apiBase: string;
	workspaceId: string;
}) {
	const [resource, setResource] = useState<Resource>("channels");
	const [workspace, setWorkspace] = useState<{ role: string }>();
	const base = `workspaces/${encodeURIComponent(workspaceId)}`;
	useEffect(() => {
		const abort = new AbortController();
		request(apiBase, base, { signal: abort.signal })
			.then((value) => {
				if (!abort.signal.aborted) setWorkspace(Workspace.parse(value));
			})
			.catch(() => {});
		return () => abort.abort();
	}, [apiBase, base]);
	return (
		<>
			<nav className="catalog-nav" aria-label="Danh mục quản lý kênh">
				{Object.entries(categories).map(([key, item]) => (
					<button
						key={key}
						type="button"
						className="secondary"
						aria-pressed={resource === key}
						onClick={() => setResource(key as Resource)}
					>
						{item.label}
					</button>
				))}
			</nav>
			<ResourceList
				key={resource}
				apiBase={apiBase}
				base={base}
				resource={resource}
				canWrite={workspace?.role === "OWNER" || workspace?.role === "ADMIN"}
			/>
		</>
	);
}
