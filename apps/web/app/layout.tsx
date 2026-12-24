import "./style.css";
export const metadata = { title: "NextSocial AI · Trạng thái hệ thống" };
export default function Layout({ children }: { children: React.ReactNode }) {
	return (
		<html lang="vi">
			<body>{children}</body>
		</html>
	);
}
