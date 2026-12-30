import "./style.css";
import { publicApiBase } from "../lib/api-config";
import "../features/management/management.css";
import "./v21.css";
import "../features/studio/film.css";
import Navigation from "./navigation";

export const metadata = { title: "NextSocial AI" };

export default function Layout({ children }: { children: React.ReactNode }) {
	return (
		<html lang="vi">
			<body>
				<a className="skip" href="#main">
					Chuyển đến nội dung
				</a>
				<div className="shell">
					<Navigation apiBase={publicApiBase()} />
					<main className="content" id="main" tabIndex={-1}>
						{children}
					</main>
				</div>
			</body>
		</html>
	);
}
