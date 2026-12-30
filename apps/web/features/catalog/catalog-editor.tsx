"use client";
import { Platform } from "@ns/contracts";
import Link from "next/link";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { request } from "../../lib/api";
import {
	categories,
	message,
	platformLabel,
	type Resource,
	type EditorState,
	type Row,
} from "./catalog-model";
async function allOptions(
	apiBase: string,
	base: string,
	resource: Resource,
	signal: AbortSignal,
) {
	const result: Row[] = [];
	const visited = new Set<string>();
	let cursor: string | null = null;
	do {
		const query = cursor ? `?cursor=${encodeURIComponent(cursor)}` : "";
		const body = await request(apiBase, `${base}/${resource}${query}`, {
			signal,
		});
		const page = categories[resource].schema.parse(body);
		result.push(...page.items);
		cursor = page.nextCursor;
		if (cursor && visited.has(cursor))
			throw new Error("Invalid pagination cursor");
		if (cursor) visited.add(cursor);
	} while (cursor);
	return result;
}

export function Editor({
	apiBase,
	base,
	resource,
	state,
	close,
	onSaved,
}: {
	apiBase: string;
	base: string;
	resource: Resource;
	state: EditorState;
	close: () => void;
	onSaved: () => void;
}) {
	const row = state.row;
	const [platform, setPlatform] = useState(
		row && "platform" in row ? row.platform : "facebook",
	);
	const [options, setOptions] = useState<Row[]>();
	const [optionError, setOptionError] = useState("");
	const [optionAttempt, setOptionAttempt] = useState(0);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	const retry = useRef<{ payload: string; key: string }>(null);
	const title = state.delete
		? "Xác nhận xóa"
		: row
			? "Chỉnh sửa"
			: "Thêm bản ghi";
	const needsOptions =
		!state.delete && (resource === "channels" || resource === "groups");

	// biome-ignore lint/correctness/useExhaustiveDependencies: retry loads the same options again.
	useEffect(() => {
		if (!needsOptions) return;
		const work = new AbortController();
		// A retry starts a new, independent load of the full option lists.
		{
			const kinds: Resource[] =
				resource === "channels" ? ["brands", "connections"] : ["channels"];
			Promise.all(
				kinds.map((kind) => allOptions(apiBase, base, kind, work.signal)),
			)
				.then((results) => {
					if (!work.signal.aborted) setOptions(results.flat());
				})
				.catch((cause) => {
					if (!work.signal.aborted) setOptionError(message(cause));
				});
		}
		return () => work.abort();
	}, [apiBase, base, resource, needsOptions, optionAttempt]);

	async function save(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const fields = new FormData(event.currentTarget);
		const name = String(fields.get("name") ?? "").trim();
		const data: Record<string, unknown> = { name };
		if (!state.delete && resource === "groups")
			data.channelIds = fields.getAll("channelIds");
		if (!state.delete && resource === "connections" && !row)
			data.provider = fields.get("provider");
		if (!state.delete && resource === "channels") {
			data.brandId = fields.get("brandId") || null;
			data.connectionId = fields.get("connectionId") || null;
			if (row) data.status = fields.get("status");
			else {
				data.platform = platform;
				data.externalId = String(fields.get("externalId") ?? "").trim();
			}
		}
		const payload = state.delete ? "" : JSON.stringify(data);
		if (payload !== retry.current?.payload)
			retry.current = { payload, key: crypto.randomUUID() };
		const target = `${base}/${resource}${row ? `/${encodeURIComponent(row.id)}` : ""}`;
		setError("");
		setBusy(true);
		try {
			await request(apiBase, target, {
				method: state.delete ? "DELETE" : row ? "PATCH" : "POST",
				headers: {
					"Content-Type": "application/json",
					"X-NextSocial": "1",
					"Idempotency-Key": retry.current.key,
				},
				body: state.delete ? undefined : payload,
			});
			onSaved();
		} catch (cause) {
			setError(message(cause));
		} finally {
			setBusy(false);
		}
	}

	const channel = row && "platform" in row ? row : undefined;
	const allBrands = options?.filter((item) => !("provider" in item));
	const connections = options?.filter(
		(item) => "provider" in item && item.provider === platform,
	);
	return (
		<form className="form catalog-editor" onSubmit={save}>
			<h3>{title}</h3>
			{error && (
				<p role="alert">
					{error}{" "}
					{error.includes("hết hạn") && (
						<Link href="/workspaces">Đăng nhập lại</Link>
					)}
				</p>
			)}
			{state.delete ? (
				<p>Xóa {row?.name} khỏi workspace này?</p>
			) : (
				<>
					<label>
						Tên{" "}
						<input
							name="name"
							defaultValue={row?.name}
							required
							maxLength={120}
						/>
					</label>
					{resource === "connections" && !row && (
						<label>
							Nền tảng
							<select name="provider">
								{Platform.options.map((id) => (
									<option key={id} value={id}>
										{platformLabel[id]}
									</option>
								))}
							</select>
						</label>
					)}
					{resource === "channels" && !row && (
						<>
							<label>
								Nền tảng
								<select
									value={platform}
									onChange={(event) =>
										setPlatform(Platform.parse(event.currentTarget.value))
									}
								>
									{Platform.options.map((id) => (
										<option key={id} value={id}>
											{platformLabel[id]}
										</option>
									))}
								</select>
							</label>
							<label>
								Mã kênh trên nền tảng
								<input name="externalId" required maxLength={128} />
							</label>
						</>
					)}
					{needsOptions &&
						!options &&
						(optionError ? (
							<div role="alert">
								<p>{optionError}</p>
								<button
									type="button"
									onClick={() => {
										setOptionError("");
										setOptionAttempt((attempt) => attempt + 1);
									}}
								>
									Tải lại lựa chọn
								</button>
							</div>
						) : (
							<p role="status">Đang tải các lựa chọn…</p>
						))}
					{resource === "groups" && options && (
						<label>
							Kênh trong nhóm
							<select
								name="channelIds"
								multiple
								defaultValue={row && "channelIds" in row ? row.channelIds : []}
							>
								{options.map((item) => (
									<option key={item.id} value={item.id}>
										{item.name}
									</option>
								))}
							</select>
						</label>
					)}
					{resource === "channels" && options && (
						<>
							<label>
								Thương hiệu
								<select name="brandId" defaultValue={channel?.brandId ?? ""}>
									<option value="">Chưa liên kết</option>
									{allBrands?.map((item) => (
										<option key={item.id} value={item.id}>
											{item.name}
										</option>
									))}
								</select>
							</label>
							<label>
								Tài khoản mô phỏng
								<select
									key={platform}
									name="connectionId"
									defaultValue={channel?.connectionId ?? ""}
								>
									<option value="">Chưa liên kết</option>
									{connections?.map((item) => (
										<option key={item.id} value={item.id}>
											{item.name}
										</option>
									))}
								</select>
							</label>
						</>
					)}
					{channel && (
						<label>
							Trạng thái
							<select name="status" defaultValue={channel.status}>
								<option value="ACTIVE">Hoạt động</option>
								<option value="PAUSED">Tạm dừng</option>
							</select>
						</label>
					)}
				</>
			)}
			<div className="catalog-actions">
				<button type="submit" disabled={busy || (needsOptions && !options)}>
					{state.delete ? "Xác nhận xóa" : "Lưu"}
				</button>
				<button
					type="button"
					className="secondary"
					disabled={busy}
					onClick={close}
				>
					Hủy
				</button>
			</div>
		</form>
	);
}
