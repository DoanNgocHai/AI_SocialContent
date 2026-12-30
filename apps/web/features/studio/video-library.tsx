import { VideoLibrary } from "@ns/contracts";
import { useEffect, useState } from "react";
import { request } from "../../lib/api";
import { message } from "../catalog/catalog-model";

function size(n: number) {
	return n < 1000
		? `${n} B`
		: `${(n / (n < 1000000 ? 1000 : 1000000)).toLocaleString("vi-VN", { maximumFractionDigits: 2 })} ${n < 1000000 ? "KB" : "MB"}`;
}

export function Library({ base, apiBase }: { base: string; apiBase: string }) {
	const [data, setData] = useState<VideoLibrary>();
	const [error, setError] = useState("");
	const [query, setQuery] = useState("");
	const [filter, setFilter] = useState("all");
	const [refresh, setRefresh] = useState(0);
	const path = `${base}/video-exports`;
	useEffect(() => {
		const controller = new AbortController();
		setData(undefined);
		setError("");
		request(apiBase, `${path}/library`, {
			signal: controller.signal,
			cache: refresh ? "reload" : "no-store",
		})
			.then((result) => {
				if (!controller.signal.aborted) setData(VideoLibrary.parse(result));
			})
			.catch((e) => {
				if (!controller.signal.aborted) setError(message(e));
			});
		return () => controller.abort();
	}, [apiBase, path, refresh]);
	const videos = data?.videos ?? [];
	const total = videos.reduce((n, v) => n + v.bytes, 0);
	const stored = videos.reduce(
		(n, v) => (v.channels.length ? n : n + v.bytes),
		0,
	);
	const term = query.trim().toLocaleLowerCase("vi");
	const visible = videos.filter(
		(v) =>
			(filter === "all" || (filter === "ready") === v.channels.length > 0) &&
			[v.title, ...v.channels.map((c) => c.name)].some((name) =>
				name.toLocaleLowerCase("vi").includes(term),
			),
	);
	return (
		<section className="panel" aria-label="Thư viện video">
			<div className="row">
				<h2>Thư viện video</h2>
				<button
					type="button"
					className="secondary"
					onClick={() => setRefresh((n) => n + 1)}
				>
					Làm mới thư viện
				</button>
			</div>
			{error ? (
				<p role="alert">{error}</p>
			) : !data ? (
				<p role="status">Đang tải thư viện…</p>
			) : (
				<>
					<p>
						<strong>
							{videos.length} bản dựng · {size(total)}
						</strong>{" "}
						·{" "}
						{data.scope === "WORKSPACE"
							? `Toàn workspace · ${size(stored)} chưa có lịch cho phép tải`
							: "Trong phạm vi được tải"}
					</p>
					<p>
						Mỗi phiên bản đã dựng theo lịch chỉ tính một lần, kể cả khi dùng cho
						nhiều kênh.
					</p>
					{!videos.length ? (
						<p>Chưa có video trong thư viện.</p>
					) : (
						<>
							<div className="tools">
								<input
									type="search"
									aria-label="Tìm video"
									placeholder="Tên bài hoặc tên kênh"
									value={query}
									onChange={(e) => setQuery(e.target.value)}
								/>
								{data.scope === "WORKSPACE" && (
									<select
										aria-label="Trạng thái video"
										value={filter}
										onChange={(e) => setFilter(e.target.value)}
									>
										<option value="all">Tất cả video</option>
										<option value="ready">Có thể tải</option>
										<option value="stored">Chỉ lưu trữ</option>
									</select>
								)}
							</div>
							{!visible.length && <p>Không tìm thấy video phù hợp.</p>}
							{visible.map((v) => (
								<details className="delivery" key={`${v.itemId}:${v.version}`}>
									<summary>
										<b>
											{v.title} · v{v.version}
										</b>{" "}
										· {size(v.bytes)} ·{" "}
										{v.channels.length
											? `${v.channels.length} kênh`
											: "Chỉ lưu trữ"}
									</summary>
									{!v.channels.length && (
										<p>
											Chỉ tải được khi còn lịch chưa xác nhận trên kênh hoạt
											động, đúng phiên bản đã duyệt.
										</p>
									)}
									{v.channels.map((c) => {
										const url = `${apiBase}/api/v1/${path}/scheduled/${c.slotId}`;
										return (
											<div className="tools" key={c.slotId}>
												<strong>{c.name}</strong>
												<a href={`${url}/video`}>Tải MP4</a>
												<a href={`${url}/caption`}>Tải caption</a>
											</div>
										);
									})}
								</details>
							))}
						</>
					)}
				</>
			)}
		</section>
	);
}
