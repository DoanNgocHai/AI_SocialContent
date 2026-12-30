export default function Loading() {
	return (
		<>
			<h1>Trạng thái kết nối</h1>
			<section className="panel" aria-busy="true">
				<p role="status">Đang kiểm tra kết nối…</p>
				<div className="skeleton" aria-hidden="true" />
				<div className="skeleton" aria-hidden="true" />
			</section>
		</>
	);
}
