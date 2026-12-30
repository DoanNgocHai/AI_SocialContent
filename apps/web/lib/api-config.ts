export function publicApiBase() {
	return (
		process.env.PUBLIC_API_BASE_URL ??
		process.env.API_BASE_URL ??
		"http://localhost:4000"
	);
}
