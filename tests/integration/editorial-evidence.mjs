const other =
	"Shorter wavelengths of light are scattered more strongly by air molecules.";
export const skySources = (quote) => [
	{
		origin: "Wikipedia",
		title: "Bầu trời",
		url: "https://vi.wikipedia.org/?curid=1",
		text: quote,
	},
	{
		title: "Rayleigh scattering",
		origin: "NASA",
		url: "https://science.nasa.gov/earth/example/",
		text: other,
	},
];
export const paired = (p, quote) => [
	{ source: 1, quote, line: p.editorial.payoff },
	{ source: 2, quote: other, line: p.editorial.payoff },
];
