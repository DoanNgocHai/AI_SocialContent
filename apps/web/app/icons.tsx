const paths = [
	"M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
	"M3 4h18v13H3z M8 21h8 M12 17v4",
	"M9 2h6v5H9z M2 16h6v6H2z M16 16h6v6h-6z M12 7v5H5v4 M12 12h7v4",
	"M3 5h18v16H3z M3 10h18 M8 3v4 M16 3v4",
	"M3 12l6 6L21 5",
	"M3 3v18h18 M7 15l5-6 4 3 5-8",
	"M3 5h7l2 3h9v12H3z",
	"M4 5h16M4 12h16M4 19h16",
	"M3 5h13v14H3z M16 10l6-4v12l-6-4z",
	"M2 5h6v6H2z M16 13h6v6h-6z M8 8h4v8h4",
	"M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0 M10 8l6 4-6 4z",
	"M4 3v18 M9 3v18 M14 5l6 15",
	"M12 2l2 8 8 2-8 2-2 8-2-8-8-2 8-2z",
	"M12 3a9 9 0 1 0 .01 0 M12 9a3 3 0 1 0 .01 0",
	"M3 11L21 3l-7 18-3-7z M11 14L21 3",
	"M18 18l4 4 M10 2a8 8 0 1 0 .01 0",
];
export function Icon({ index }: { index: number }) {
	return (
		<svg
			aria-hidden="true"
			width="18"
			height="18"
			fill="none"
			stroke="currentColor"
			strokeLinejoin="round"
			strokeLinecap="round"
			strokeWidth="1.8"
			viewBox="0 0 24 24"
		>
			<path d={paths[index]} />
		</svg>
	);
}
