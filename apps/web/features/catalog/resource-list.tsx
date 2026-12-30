"use client";
import { ConsentControls } from "./consent-controls";
import Link from "next/link";
import { useEffect, useState } from "react";
import { request, errorStatus } from "../../lib/api";
import {
	categories,
	message,
	platformLabel,
	statuses,
	type Resource,
	type EditorState,
	type Row,
} from "./catalog-model";
import { Editor } from "./catalog-editor";
export function ResourceList({
	apiBase,
	base,
	resource,
	canWrite,
}: {
	apiBase: string;
	base: string;
	resource: Resource;
	canWrite: boolean;
}) {
	const [rows, setRows] = useState<Row[]>([]);
	const [cursor, setCursor] = useState<string | null>(null);
	const [load, setLoad] = useState<{ cursor: string | null }>({ cursor: null });
	const [busy, setBusy] = useState(true);
	const [error, setError] = useState<{ status: number; text: string }>();
	const [filter, setFilter] = useState("");
	const [editor, setEditor] = useState<EditorState>();
	const route = `${base}/${resource}`;

	useEffect(() => {
		const abort = new AbortController();
		setBusy(true);
		setError(undefined);
		const query = load.cursor
			? `?cursor=${encodeURIComponent(load.cursor)}`
			: "";
		request(apiBase, route + query, { signal: abort.signal })
			.then((body) => {
				const result = categories[resource].schema.parse(body);
				if (abort.signal.aborted) return;
				setRows((existing) =>
					load.cursor ? [...existing, ...result.items] : result.items,
				);
				setCursor(result.nextCursor);
			})
			.catch((cause) => {
				if (abort.signal.aborted) return;
				const status = errorStatus(cause);
				if (status === 401 || status === 403) {
					setRows([]);
					setCursor(null);
				}
				setError({ status, text: message(cause) });
			})
			.finally(() => {
				if (!abort.signal.aborted) setBusy(false);
			});
		return () => abort.abort();
	}, [apiBase, route, resource, load]);

	const visible = rows.filter((row) =>
		row.name
			.toLocaleLowerCase("vi")
			.includes(filter.trim().toLocaleLowerCase("vi")),
	);
	return (
		<section className="panel catalog" aria-busy={busy}>
			<h2>{categories[resource].label}</h2>
			{canWrite && !editor && (
				<button type="button" onClick={() => setEditor({})}>
					Thêm mới
				</button>
			)}
			{editor && (
				<Editor
					apiBase={apiBase}
					base={base}
					resource={resource}
					state={editor}
					close={() => setEditor(undefined)}
					onSaved={() => {
						setEditor(undefined);
						setLoad({ cursor: null });
					}}
				/>
			)}
			<label>
				Tìm trong danh sách đã tải
				<input
					type="search"
					value={filter}
					onChange={(event) => setFilter(event.currentTarget.value)}
				/>
			</label>
			{busy && <p role="status">Đang tải danh mục…</p>}
			{error && (
				<div role="alert">
					<p>{error.text}</p>
					{error.status === 401 && (
						<Link href="/workspaces">Về trang đăng nhập</Link>
					)}
					{error.status !== 401 && error.status !== 403 && (
						<button type="button" onClick={() => setLoad({ ...load })}>
							Thử lại
						</button>
					)}
				</div>
			)}
			{!busy && !error && visible.length === 0 && (
				<p>{rows.length ? "Không có kết quả tìm kiếm." : "Chưa có bản ghi."}</p>
			)}
			<ul className="catalog-list">
				{visible.map((row) => (
					<li key={row.id}>
						<div>
							<strong>{row.name}</strong>
							{"platform" in row && (
								<small>
									{platformLabel[row.platform]} · {statuses[row.status]}
								</small>
							)}
							{"provider" in row && (
								<small>
									{platformLabel[row.provider]} · {statuses[row.status]}
								</small>
							)}
							{"channelIds" in row && (
								<small>{row.channelIds.length} kênh</small>
							)}
						</div>
						{"provider" in row && (
							<ConsentControls
								connection={row}
								apiBase={apiBase}
								route={route}
								canWrite={canWrite && !editor}
								saved={(value) =>
									setRows((previous) =>
										previous.map((item) =>
											item.id === value.id ? value : item,
										),
									)
								}
							/>
						)}
						{canWrite && !editor && (
							<div className="catalog-actions">
								<button
									type="button"
									className="secondary"
									aria-label={`Sửa ${row.name}`}
									onClick={() => setEditor({ row })}
								>
									Sửa
								</button>
								<button
									type="button"
									className="secondary"
									aria-label={`Xóa ${row.name}`}
									onClick={() => setEditor({ row, delete: true })}
								>
									Xóa
								</button>
							</div>
						)}
					</li>
				))}
			</ul>
			{cursor && (
				<button
					type="button"
					disabled={busy}
					onClick={() => setLoad({ cursor })}
				>
					Tải thêm
				</button>
			)}
		</section>
	);
}
