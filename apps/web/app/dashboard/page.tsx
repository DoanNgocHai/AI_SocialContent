import { Health } from "@ns/contracts";
import Refresh from "./refresh";
export const dynamic = "force-dynamic";
async function readiness() {
	try {
		const res = await fetch(
			`${process.env.API_BASE_URL ?? "http://localhost:4000"}/api/v1/ready`,
			{ cache: "no-store", signal: AbortSignal.timeout(4500) },
		);
		if (res.status === 200 || res.status === 503)
			return Health.parse(await res.json());
	} catch {}
	return Health.parse({ status: "offline", services: {} });
}
export default async function Dashboard() {
	const { status, services } = await readiness();
	return (
		<main>
			<header>
				<strong>
					<span>N</span> NextSocial AI
				</strong>
				<small>Chế độ mô phỏng</small>
			</header>
			<article>
				<p>HỆ THỐNG · P1</p>
				<h1>Trạng thái kết nối</h1>
				<section>
					<h2 data-state={status}>
						{
							{
								ready: "Sẵn sàng",
								degraded: "Gián đoạn một phần",
								offline: "Không thể kết nối API",
							}[status]
						}
					</h2>
					{Object.entries({
						"NestJS API": status !== "offline",
						PostgreSQL: services.postgres,
						Redis: services.redis,
					}).map(([name, state]) => (
						<div key={name}>
							{name}
							<b data-state={state ? "ready" : "offline"}>
								{state === undefined
									? "Chưa xác định"
									: state
										? "Đã kết nối"
										: "Mất kết nối"}
							</b>
						</div>
					))}
					<Refresh />
				</section>
				<footer>Chỉ dùng dịch vụ miễn phí · Đã tắt đăng bài thật</footer>
			</article>
		</main>
	);
}
