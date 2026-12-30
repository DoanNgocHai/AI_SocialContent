"use client";
import { PlannerView, Workspace } from "@ns/contracts";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { request } from "../lib/api";
import { Icon } from "./icons";

const sections = [
	{ slug: "operations", label: "Vận hành", group: "Tổng quan", icon: 13 },
	{ slug: "overview", label: "Tổng quan", group: "Tổng quan", icon: 0 },
	{ slug: "channels", label: "Kênh đa nền tảng", group: "Tổng quan", icon: 1 },
	{ slug: "map", label: "Sơ đồ kênh", group: "Tổng quan", icon: 2 },
	{ slug: "catalog", label: "Danh mục", group: "Tổng quan", icon: 11 },
	{ slug: "campaigns", label: "Chiến dịch", group: "Tổng quan", icon: 6 },
	{ slug: "planner", label: "Nội dung và lịch", group: "Nội dung", icon: 7 },
	{ slug: "studio", label: "Video Studio", group: "Nội dung", icon: 8 },
	{ slug: "review", label: "Chờ duyệt", group: "Nội dung", icon: 4 },
	{
		slug: "delivery",
		label: "Trung tâm đăng bài",
		group: "Nội dung",
		icon: 14,
	},
	{ slug: "calendar", label: "Lịch phân phối", group: "Nội dung", icon: 3 },
	{ slug: "ai", label: "Cài đặt AI", group: "AI", icon: 5 },
	{ slug: "video-skills", label: "Video Skills", group: "AI", icon: 11 },
	{ slug: "playground", label: "AI Playground", group: "AI", icon: 8 },
];
const globalLinks = [
	{ href: "/workspaces", label: "Workspace", group: "Hệ thống", icon: 13 },
	{
		href: "/dashboard",
		label: "Trạng thái hệ thống",
		group: "Hệ thống",
		icon: 5,
	},
];

export default function Navigation({ apiBase }: { apiBase: string }) {
	const path = usePathname();
	const root = path.match(/^\/workspaces\/[^/]+/)?.[0];
	const destinations = [
		...(root
			? sections.map((item) => ({ ...item, href: `${root}/${item.slug}` }))
			: []),
		...globalLinks,
	];
	const [workspace, setWorkspace] = useState<Workspace>();
	const [open, setOpen] = useState(false);
	const [query, setQuery] = useState("");
	const [mode, setMode] = useState<"search" | "assistant">("search");
	const [data, setData] = useState<PlannerView>();
	const [failed, setFailed] = useState(false);
	const [dark, setDark] = useState(false);
	const palette = useRef<HTMLDialogElement>(null);
	const trigger = useRef<HTMLButtonElement>(null);
	const menu = useRef<HTMLButtonElement>(null);
	const current =
		workspace && root === `/workspaces/${encodeURIComponent(workspace.id)}`
			? workspace
			: undefined;
	useEffect(() => {
		const theme = localStorage.getItem("ns-theme");
		const value = theme
			? theme === "dark"
			: matchMedia("(prefers-color-scheme:dark)").matches;
		document.documentElement.dataset.theme = value ? "dark" : "light";
		setDark(value);
		function shortcut(event: KeyboardEvent) {
			if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
				event.preventDefault();
				trigger.current?.click();
			}
			if (
				event.key === "Escape" &&
				menu.current?.getAttribute("aria-expanded") === "true"
			) {
				setOpen(false);
				menu.current.focus();
			}
		}
		window.addEventListener("keydown", shortcut);
		return () => window.removeEventListener("keydown", shortcut);
	}, []);
	useEffect(() => {
		const abort = new AbortController();
		setWorkspace(undefined);
		if (root)
			request(apiBase, root.slice(1), { signal: abort.signal })
				.then((r) => {
					if (!abort.signal.aborted) setWorkspace(Workspace.parse(r));
				})
				.catch(() => {});
		return () => abort.abort();
	}, [apiBase, root]);
	const loading = useRef<AbortController | null>(null);
	function show(next: "search" | "assistant") {
		setOpen(false);
		setQuery("");
		setMode(next);
		setData(undefined);
		setFailed(false);
		palette.current?.showModal();
		loading.current?.abort();
		if (!root) return;
		const abort = new AbortController();
		loading.current = abort;
		request(apiBase, `${root.slice(1)}/planner`, { signal: abort.signal })
			.then((r) => {
				if (!abort.signal.aborted) setData(PlannerView.parse(r));
			})
			.catch(() => {
				if (!abort.signal.aborted) setFailed(true);
			});
	}
	const results = [
		...destinations,
		...(data?.channels.map((c) => ({
			label: c.name,
			href: `${root}/channels?q=${encodeURIComponent(c.name)}`,
		})) ?? []),
		...(data?.items.map((i) => ({
			label: i.title,
			href: `${root}/planner?item=${i.itemId}`,
		})) ?? []),
	].filter((r) =>
		r.label
			.toLocaleLowerCase("vi")
			.includes(query.trim().toLocaleLowerCase("vi")),
	);
	return (
		<>
			{open && (
				<button
					type="button"
					aria-label="Đóng menu"
					className="shade"
					onClick={() => setOpen(false)}
				/>
			)}
			<aside id="sidebar" className={open ? "sidebar open" : "sidebar"}>
				<Link
					className="brand"
					href={root ? `${root}/overview` : "/workspaces"}
					onClick={() => setOpen(false)}
				>
					<span className="mark">N</span>NextSocial <em>AI</em>
				</Link>
				{root && (
					<Link
						href="/workspaces"
						className="switcher"
						onClick={() => setOpen(false)}
					>
						<b className="avatar">
							{current?.name.slice(0, 2).toUpperCase() ?? "NS"}
						</b>
						<span>
							{current?.name ?? "Workspace"}
							<small>{current?.role}</small>
						</span>
						⌄
					</Link>
				)}
				<nav aria-label="Điều hướng chính">
					{destinations.map((item, i) => (
						<div key={item.href}>
							{destinations[i - 1]?.group !== item.group && (
								<small>{item.group}</small>
							)}
							<Link
								onClick={() => setOpen(false)}
								href={item.href}
								aria-current={path === item.href ? "page" : undefined}
							>
								<Icon index={item.icon} />
								{item.label}
							</Link>
						</div>
					))}
				</nav>
			</aside>
			<header className="topbar">
				{root && path === root + "/studio" && (
					<Link
						className="studio-brand"
						href={root + "/overview"}
						aria-label="Về NextSocial"
					>
						<b>N</b> NextSocial
					</Link>
				)}
				<button
					ref={menu}
					type="button"
					className="menu"
					aria-controls="sidebar"
					aria-expanded={open}
					aria-label="Mở menu"
					onClick={() => setOpen(!open)}
				>
					☰
				</button>
				<button
					className="quick"
					type="button"
					ref={trigger}
					aria-label="Tìm nhanh"
					onClick={() => show("search")}
				>
					<Icon index={15} />
					<span>Tìm nhanh…</span>
					<span className="sr">Đi tới trang</span>
					<kbd>Ctrl K</kbd>
				</button>
				<span className="policy">FREE_ONLY</span>
				<button
					type="button"
					aria-label="Chế độ tối"
					aria-pressed={dark}
					onClick={() => {
						const theme = dark ? "light" : "dark";
						document.documentElement.dataset.theme = theme;
						localStorage.setItem("ns-theme", theme);
						setDark(!dark);
					}}
				>
					{dark ? "☀" : "◐"}
				</button>
				{root && (
					<button
						className="assistant"
						type="button"
						onClick={() => show("assistant")}
					>
						✦ Copilot
					</button>
				)}
				<Link
					className="avatar"
					href="/workspaces"
					aria-label="Tài khoản của tôi"
				>
					{current?.role.slice(0, 2) ?? "NS"}
				</Link>
			</header>
			<dialog
				ref={palette}
				aria-labelledby="palette-title"
				onClose={() => {
					loading.current?.abort();
					trigger.current?.focus();
				}}
			>
				<h2 id="palette-title">
					{mode === "search" ? "Tìm nhanh" : "Copilot · Tổng hợp công việc"}
				</h2>
				{mode === "search" ? (
					<>
						<input
							aria-label="Tìm màn hình, kênh hoặc bài viết"
							placeholder="Tên màn hình, kênh, bài viết…"
							value={query}
							onChange={(e) => setQuery(e.target.value)}
						/>
						<nav>
							{results.slice(0, 40).map((r) => (
								<Link
									key={r.href + r.label}
									href={r.href}
									onClick={() => palette.current?.close()}
								>
									{r.label}
								</Link>
							))}
						</nav>
						{!results.length && <p>Không tìm thấy kết quả.</p>}
					</>
				) : data ? (
					<>
						<p>
							{data.items.filter((i) => !i.approved).length} bài chờ duyệt ·{" "}
							{data.slots.filter((s) => s.status === "NEEDS_REVIEW").length}{" "}
							lịch cần cập nhật
						</p>
						<Link
							href={`${root}/planner`}
							onClick={() => palette.current?.close()}
						>
							Mở nội dung và lịch →
						</Link>
					</>
				) : (
					!failed && <p>Đang tải…</p>
				)}
				{failed && <p role="alert">Không tải được dữ liệu workspace.</p>}
				<form method="dialog">
					<button type="submit" className="secondary">
						Đóng
					</button>
				</form>
			</dialog>
		</>
	);
}
