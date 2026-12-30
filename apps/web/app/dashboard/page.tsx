import { readiness } from "../../features/system/readiness";
import Refresh from "./refresh";

export const dynamic = "force-dynamic";

const labels = {
	ready: "Sẵn sàng",
	degraded: "Gián đoạn một phần",
	offline: "Không thể kết nối API",
};

export default async function Dashboard() {
	const { status, services } = await readiness();
	return (
		<>
			<h1>Trạng thái kết nối</h1>
			<section className="panel" aria-label="Dịch vụ">
				<h2 data-state={status}>{labels[status]}</h2>
				<dl className="services">
					{Object.entries({
						"NestJS API": status !== "offline",
						PostgreSQL: services.postgres,
						Redis: services.redis,
					}).map(([name, state]) => (
						<div key={name}>
							<dt>{name}</dt>
							<dd
								data-state={
									state === undefined ? undefined : state ? "ready" : "offline"
								}
							>
								{state === undefined
									? "Chưa xác định"
									: state
										? "Đã kết nối"
										: "Mất kết nối"}
							</dd>
						</div>
					))}
				</dl>
				<Refresh />
			</section>
		</>
	);
}
