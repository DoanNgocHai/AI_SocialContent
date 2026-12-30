"use client";

import { Login, Session, Workspace, WorkspacePage } from "@ns/contracts";
import Link from "next/link";
import { type FormEvent, useEffect, useEffectEvent, useState } from "react";
import { errorStatus, request } from "../../lib/api";

type AccountState = "loading" | "anonymous" | "signed-in" | "offline";
const mutationHeaders = { "X-NextSocial": "1" };

export function WorkspaceAccount({ apiBase }: { apiBase: string }) {
	const [state, setState] = useState<AccountState>("loading");
	const [attempt, setAttempt] = useState(0);
	const [notice, setNotice] = useState("");
	const [busy, setBusy] = useState(false);

	// biome-ignore lint/correctness/useExhaustiveDependencies: explicit retry reapplies the same request.
	useEffect(() => {
		const work = new AbortController();
		request(apiBase, "session", { signal: work.signal })
			.then((body) => {
				Session.parse(body);
				if (!work.signal.aborted) setState("signed-in");
			})
			.catch((error) => {
				if (!work.signal.aborted)
					setState(errorStatus(error) === 401 ? "anonymous" : "offline");
			});
		return () => work.abort();
	}, [apiBase, attempt]);

	function expire() {
		setNotice("Phiên đã hết hạn. Vui lòng đăng nhập lại.");
		setState("anonymous");
	}

	async function login(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const form = event.currentTarget;
		const fields = new FormData(form);
		const loginInput = Login.safeParse({
			email: String(fields.get("email") ?? "").trim(),
			password: fields.get("password"),
		});
		if (!loginInput.success) {
			setNotice("Kiểm tra lại email và mật khẩu.");
			return;
		}
		setNotice("");
		setBusy(true);
		try {
			const body = await request(apiBase, "session", {
				method: "POST",
				headers: { ...mutationHeaders, "Content-Type": "application/json" },
				body: JSON.stringify(loginInput.data),
			});
			Session.parse(body);
			form.reset();
			setState("signed-in");
		} catch (error) {
			const status = errorStatus(error);
			setNotice(
				status === 401
					? "Email hoặc mật khẩu không đúng."
					: status === 429
						? "Bạn đã thử quá nhiều lần. Vui lòng đợi rồi thử lại."
						: status === 403
							? "Yêu cầu đăng nhập bị từ chối. Kiểm tra địa chỉ web và API."
							: "Không thể đăng nhập. Vui lòng thử lại.",
			);
		} finally {
			setBusy(false);
		}
	}

	async function logout() {
		setBusy(true);
		setNotice("");
		try {
			await request(apiBase, "session", {
				method: "DELETE",
				headers: mutationHeaders,
			});
			setState("anonymous");
		} catch (error) {
			if (errorStatus(error) === 401) expire();
			else setNotice("Chưa đăng xuất được. Vui lòng thử lại.");
		} finally {
			setBusy(false);
		}
	}

	return (
		<section className="panel" aria-busy={busy || state === "loading"}>
			{notice && <p role="alert">{notice}</p>}
			{state === "loading" && <p role="status">Đang kiểm tra phiên…</p>}
			{state === "offline" && (
				<>
					<p role="status">Không thể kiểm tra phiên.</p>
					<button
						type="button"
						onClick={() => {
							setState("loading");
							setAttempt(attempt + 1);
						}}
					>
						Thử lại
					</button>
				</>
			)}
			{state === "anonymous" && (
				<form className="form" onSubmit={login}>
					<h2>Đăng nhập</h2>
					<label>
						Email
						<input
							name="email"
							type="email"
							autoComplete="username"
							maxLength={254}
							required
						/>
					</label>
					<label>
						Mật khẩu
						<input
							name="password"
							type="password"
							autoComplete="current-password"
							maxLength={256}
							required
						/>
					</label>
					<button type="submit" disabled={busy}>
						{busy ? "Đang đăng nhập…" : "Đăng nhập"}
					</button>
				</form>
			)}
			{state === "anonymous" && <Join apiBase={apiBase} />}
			{state === "signed-in" && (
				<>
					<button
						type="button"
						className="secondary"
						disabled={busy}
						onClick={logout}
					>
						Đăng xuất
					</button>
					<WorkspacePicker apiBase={apiBase} onExpired={expire} />
				</>
			)}
		</section>
	);
}

function Join({ apiBase }: { apiBase: string }) {
	const [busy, setBusy] = useState(false);
	const [notice, setNotice] = useState("");
	return (
		<details>
			<summary>Nhận lời mời workspace</summary>
			<p>
				Dùng mật khẩu hiện tại nếu đã có tài khoản. Nếu là người mới, đặt mật
				khẩu từ 12 ký tự.
			</p>
			<form
				className="form"
				onSubmit={async (e) => {
					e.preventDefault();
					const form = e.currentTarget;
					setBusy(true);
					setNotice("");
					try {
						await request(apiBase, "invitations/accept", {
							method: "POST",
							headers: {
								...mutationHeaders,
								"Content-Type": "application/json",
							},
							body: JSON.stringify(Object.fromEntries(new FormData(form))),
						});
						form.reset();
						setNotice("Đã tham gia workspace. Hãy đăng nhập ở trên.");
					} catch (e) {
						setNotice(
							errorStatus(e) === 429
								? "Hãy thử lại sau một phút."
								: "Kiểm tra mã còn hạn, địa chỉ nhận lời mời và mật khẩu.",
						);
					} finally {
						setBusy(false);
					}
				}}
			>
				<label>
					Địa chỉ nhận lời mời
					<input required type="email" name="email" maxLength={254} />
				</label>
				<label>
					Mã mời
					<input
						required
						name="code"
						autoComplete="off"
						pattern="[a-f0-9]{64}"
					/>
				</label>
				<label>
					Thông tin đăng nhập · dùng mật khẩu hiện có hoặc đặt mới
					<input
						type="password"
						name="password"
						autoComplete="off"
						required
						maxLength={256}
					/>
				</label>
				<button disabled={busy} type="submit">
					Tham gia workspace
				</button>
			</form>
			{notice && <p role="status">{notice}</p>}
		</details>
	);
}
function WorkspacePicker({
	apiBase,
	onExpired,
}: {
	apiBase: string;
	onExpired: () => void;
}) {
	const [items, setItems] = useState<Workspace[]>([]);
	const [cursor, setCursor] = useState<string | null>("");
	const [selected, setSelected] = useState("");
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	const [pageRequest, setPageRequest] = useState({ cursor: "" });
	const notifyExpired = useEffectEvent(onExpired);

	useEffect(() => {
		const work = new AbortController();
		const pageCursor = pageRequest.cursor;
		const query = pageCursor ? `?cursor=${encodeURIComponent(pageCursor)}` : "";
		setBusy(true);
		setError("");
		request(apiBase, `workspaces${query}`, { signal: work.signal })
			.then((body) => {
				const page = WorkspacePage.parse(body);
				if (work.signal.aborted) return;
				setItems((old) => (pageCursor ? [...old, ...page.items] : page.items));
				setCursor(page.nextCursor);
			})
			.catch((cause) => {
				if (work.signal.aborted) return;
				if (errorStatus(cause) === 401) notifyExpired();
				else setError("Không thể tải danh sách workspace.");
			})
			.finally(() => {
				if (!work.signal.aborted) setBusy(false);
			});
		return () => work.abort();
	}, [apiBase, pageRequest]);

	return (
		<div className="workspace-picker">
			<label>
				Chọn workspace
				<select
					value={selected}
					onChange={(event) => setSelected(event.target.value)}
				>
					<option value="">Chọn một workspace</option>
					{items.map((workspace) => (
						<option key={workspace.id} value={workspace.id}>
							{workspace.name}
						</option>
					))}
				</select>
			</label>
			{busy && <p role="status">Đang tải danh sách workspace…</p>}
			{error && <p role="alert">{error}</p>}
			{!busy && !error && items.length === 0 && <p>Bạn chưa có workspace.</p>}
			{!busy && (error || cursor) && (
				<button
					type="button"
					onClick={() => setPageRequest({ cursor: cursor ?? "" })}
				>
					{error ? "Thử lại" : "Tải thêm workspace"}
				</button>
			)}
			{selected && (
				<WorkspaceDetails
					key={selected}
					apiBase={apiBase}
					id={selected}
					onExpired={onExpired}
				/>
			)}
		</div>
	);
}

function WorkspaceDetails({
	apiBase,
	id,
	onExpired,
}: {
	apiBase: string;
	id: string;
	onExpired: () => void;
}) {
	const [detail, setDetail] = useState<Workspace | null>(null);
	const [state, setState] = useState<
		"loading" | "forbidden" | "error" | "ready"
	>("loading");
	const [attempt, setAttempt] = useState(0);
	const notifyExpired = useEffectEvent(onExpired);
	// biome-ignore lint/correctness/useExhaustiveDependencies: explicit retry reapplies the same request.
	useEffect(() => {
		const work = new AbortController();
		request(apiBase, `workspaces/${encodeURIComponent(id)}`, {
			signal: work.signal,
		})
			.then((body) => {
				const workspace = Workspace.parse(body);
				if (workspace.id !== id) throw new Error("Unexpected workspace");
				if (work.signal.aborted) return;
				setDetail(workspace);
				setState("ready");
			})
			.catch((error) => {
				if (work.signal.aborted) return;
				const status = errorStatus(error);
				if (status === 401) notifyExpired();
				else setState(status === 403 ? "forbidden" : "error");
			});
		return () => work.abort();
	}, [apiBase, id, attempt]);

	return (
		<div className="workspace-details" aria-busy={state === "loading"}>
			{state === "loading" && <p role="status">Đang tải workspace…</p>}
			{state === "forbidden" && (
				<p role="alert">Bạn không có quyền truy cập workspace này.</p>
			)}
			{state === "error" && (
				<>
					<p role="alert">Không thể tải workspace.</p>
					<button
						type="button"
						onClick={() => {
							setState("loading");
							setAttempt(attempt + 1);
						}}
					>
						Thử lại
					</button>
				</>
			)}
			{detail && state === "ready" && (
				<>
					<h2>{detail.name}</h2>
					<p>
						<Link
							href={`/workspaces/${encodeURIComponent(detail.id)}/overview`}
						>
							Tổng quan
						</Link>
					</p>
					<p>
						<Link href={`/workspaces/${encodeURIComponent(detail.id)}/planner`}>
							Nội dung và lịch
						</Link>
					</p>
					<Link href={`/workspaces/${encodeURIComponent(detail.id)}/catalog`}>
						Quản lý kênh
					</Link>
					<p>
						Vai trò <strong>{detail.role}</strong>
					</p>
				</>
			)}
		</div>
	);
}
