import { ResearchLinks, topicRoute } from "@ns/contracts";

const clean = (s) => s.normalize("NFC").replace(/\s+/gu, " ").trim();
const text = (value) =>
	typeof value === "string"
		? clean(
				value
					.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
					.replace(/<[^>]+>/g, " ")
					.replace(
						/&(?:nbsp|amp|quot|lt|gt|#8217|#39);/g,
						(s) =>
							({
								"&nbsp;": " ",
								"&amp;": "&",
								"&quot;": '"',
								"&lt;": "<",
								"&gt;": ">",
								"&#8217;": "’",
								"&#39;": "'",
							})[s],
					),
			)
		: "";
const key = (s) => clean(s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " "));
const words = (s) =>
	new Set(
		key(s)
			.split(" ")
			.filter((t) => t.length > 1),
	);
const overlap = (terms, s) => {
	const set = words(s);
	return [...terms].filter((t) => set.has(t)).length / terms.size;
};

// Endpoints are constants. Never follow a link returned by a search engine.
async function read(fetcher, base, params) {
	const url = new URL(base);
	url.search = new URLSearchParams(params).toString();
	const res = await fetcher(url, {
		redirect: "error",
		signal: AbortSignal.timeout(10000),
		headers: {
			"User-Agent": "NextSocialStudio/1.0 (local editorial research)",
			Accept: "application/json",
		},
	});
	if (!res.ok || !res.body) throw Error("Source unavailable");
	const chunks = [];
	let size = 0;
	for await (const part of res.body) {
		size += part.length;
		if (size > 1500000) throw Error("Oversized response");
		chunks.push(part);
	}
	return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}
function termsFor(topic) {
	return clean(topic)
		.replace(
			/(điều gì sẽ xảy ra|chuyện gì sẽ xảy ra|sẽ ra sao|nếu như|nếu|giả sử|tại sao|vì sao|là gì|thì sao|what if|hãy giải thích|như thế nào)/gi,
			" ",
		)
		.replace(/[^\p{L}\p{N} ]/gu, " ")
		.trim()
		.split(/\s+/)
		.slice(0, 9)
		.join(" ");
}
async function wiki(fetcher, q) {
	const result = await read(fetcher, "https://vi.wikipedia.org/w/api.php", {
		action: "query",
		format: "json",
		formatversion: "2",
		generator: "search",
		gsrsearch: q,
		gsrnamespace: "0",
		gsrlimit: "5",
		prop: "extracts|langlinks",
		lllang: "en",
		lllimit: "10",
		exintro: "1",
		explaintext: "1",
		exchars: "1100",
		exlimit: "5",
	});
	return (result.query?.pages ?? []).map((p) => ({
		title: p.title,
		english: p.langlinks?.[0]?.title,
		url: `https://vi.wikipedia.org/?curid=${p.pageid}`,
		origin: "Wikipedia",
		text: p.extract,
	}));
}
function englishTerms(q, pages) {
	const pairs = [
		[/bầu trời.*xanh|tán xạ rayleigh/iu, "Rayleigh scattering"],
		[/trái đất.*quay/iu, "Earth rotation"],
		[/nhật thực/iu, "solar eclipse"],
		[/nguyệt thực/iu, "lunar eclipse"],
		[/hố đen|lỗ đen/iu, "black hole"],
		[/giấc mơ|mơ khi ngủ|nằm mơ/iu, "dreaming"],
		[/ký ức sai|trí nhớ sai|ký ức giả/iu, "false memory"],
		[/biến đổi khí hậu/iu, "climate change"],
		[/lịch sử (nghề |ngành |máy )?in/iu, "history of printing"],
		[/lạm phát/iu, "economic inflation"],
	];
	for (const [pattern, term] of pairs) if (pattern.test(q)) return term;
	const named = /^(hiệu ứng|hội chứng|nghịch lý) ([\w -]+)$/iu.exec(q);
	if (named)
		return (
			named[2] +
			" " +
			{ "hiệu ứng": "effect", "hội chứng": "syndrome", "nghịch lý": "paradox" }[
				named[1].toLowerCase()
			]
		);
	const best = pages.find(
		(p) => p.english && overlap(words(q), p.title) >= 0.75,
	);
	return best ? termsFor(best.english) : q;
}
const doiOf = (s) =>
	typeof s === "string" && /^10\.\d{4,9}\/[-._;()/:a-z0-9]+$/i.test(s)
		? s.toLowerCase()
		: undefined;
async function crossref(fetcher, q) {
	const data = await read(fetcher, "https://api.crossref.org/works", {
		"query.title": q,
		filter: "has-abstract:true,type:journal-article",
		rows: "15",
		select: "title,DOI,publisher,abstract,issued,container-title,author",
	});
	return (data.message?.items ?? []).flatMap((p) => {
		const doi = doiOf(p.DOI);
		if (!doi || !p.publisher) return [];
		return [
			{
				title: text(p.title?.[0]),
				url: `https://doi.org/${doi}`,
				doi,
				origin: text(p.publisher),
				author: text(p.author?.[0]?.family),
				journal: text(p["container-title"]?.[0]),
				year: p.issued?.["date-parts"]?.[0]?.[0],
				text: text(p.abstract),
			},
		];
	});
}
async function europePMC(fetcher, q) {
	const data = await read(
		fetcher,
		"https://www.ebi.ac.uk/europepmc/webservices/rest/search",
		{
			query: `TITLE_ABS:"${q}" AND HAS_ABSTRACT:y AND SRC:MED`,
			format: "json",
			resultType: "core",
			pageSize: "8",
		},
	);
	return (data.resultList?.result ?? []).flatMap((p) => {
		const journal = text(p.journalInfo?.journal?.title ?? p.journalTitle);
		if (
			!journal ||
			p.source !== "MED" ||
			!/^\d+$/.test(p.id) ||
			p.isRetracted === "Y"
		)
			return [];
		return [
			{
				title: text(p.title),
				url: `https://europepmc.org/article/MED/${p.id}`,
				doi: doiOf(p.doi),
				origin: journal,
				author: text(p.authorList?.author?.[0]?.lastName),
				journal,
				year: p.pubYear,
				text: text(p.abstractText),
			},
		];
	});
}
async function nasa(fetcher, q) {
	const data = await read(
		fetcher,
		"https://science.nasa.gov/wp-json/wp/v2/posts",
		{ search: q, per_page: "4", _fields: "title,link,content,date" },
	);
	return data.map((p) => ({
		title: text(p.title?.rendered),
		url: p.link,
		origin: "NASA",
		year: p.date?.slice(0, 4),
		text: text(p.content?.rendered),
	}));
}
// The planet must be the subject of the rotation, not a size comparison.
const earthSpin =
	/\b(?:earth(?:[’']s)?\s+(?:axial\s+)?(?:rotation|rotates|spins)|rotation of (?:the )?earth)\b/i;
// Keep contiguous original sentences. Prefer the passage where the topic is explained.
function excerpt(all, q) {
	if (all.length <= 1100) return all;
	const paragraphs = all.split(/(?<=[.!?])\s+(?=[\p{Lu}0-9])/u);
	const focus = words(q);
	let start = 0,
		best = -1,
		offset = 0,
		previous = 0,
		prior = 0;
	for (const [i, part] of paragraphs.entries()) {
		let score = overlap(focus, part);
		if (part.toLowerCase().includes(q.toLowerCase())) score += 1;
		if (
			q === "Rayleigh scattering" &&
			/\b(blue|sky|skies|wavelengths?)\b/i.test(part)
		)
			score += 2;
		// Navigation headers and captions may contain a keyword without any explanation.
		if (q === "Earth rotation" && earthSpin.test(part)) score += 3;
		if (part.length > 500) score -= 1;
		if (i > 0) score += 0.6 * overlap(focus, paragraphs[i - 1]);
		if (i + 1 < paragraphs.length)
			score += 0.3 * overlap(focus, paragraphs[i + 1]);
		if (score > best) {
			best = score;
			start = offset;
			previous = prior;
		}
		prior = offset;
		offset += part.length + 1;
	}
	// Keep context before and after the matched sentence, up to the provider limit.
	const first = start - previous <= 250 ? previous : start;
	let clip = all.slice(first, first + 1100).trim();
	if (first + 1100 < all.length) {
		const end = Math.max(
			clip.lastIndexOf(". "),
			clip.lastIndexOf("! "),
			clip.lastIndexOf("? "),
		);
		if (end >= Math.max(400, start - first)) clip = clip.slice(0, end + 1);
	}
	return clip;
}
function rank(items, q) {
	const terms = words(q);
	if (!terms.size) return [];
	return items
		.flatMap((doc) => {
			if (
				typeof doc.text !== "string" ||
				!ResearchLinks.safeParse([{ title: doc.title, url: doc.url }])
					.success ||
				!doc.origin
			)
				return [];
			const all = clean(doc.text);
			const title = overlap(terms, doc.title);
			if (doc.origin === "Wikipedia") {
				const lead = all.slice(0, 220);
				if (
					/(bộ phim|phim điện ảnh|loạt phim|tiểu thuyết|trò chơi|album|bài hát|phim kinh dị)/iu.test(
						lead,
					) &&
					!/(phim|tiểu thuyết|trò chơi|album|bài hát)/iu.test(q)
				)
					return [];
				if (title < 0.75 && !key(lead).includes(key(q))) return [];
			}
			const body = overlap(terms, all);
			if (
				all.length < 90 ||
				Math.max(title, body) < (terms.size <= 3 ? 1 : 0.75) ||
				/^(retracted|retraction|correction)\b/i.test(doc.title)
			)
				return [];
			const pos = all.toLowerCase().indexOf(q.toLowerCase());
			const passage = excerpt(all, q);
			if (title < 0.5 && overlap(terms, passage) < 0.6) return [];
			if (q === "Earth rotation" && !earthSpin.test(passage)) return [];
			if (
				q === "Earth rotation" &&
				/\bsummary of (?:research activities|works)\b/i.test(passage) &&
				!/\b(?:we found|results show|evidence for)\b/i.test(passage)
			)
				return [];
			if (
				doc.origin !== "Wikipedia" &&
				/^(hiệu ứng|hội chứng|nghịch lý) /iu.test(q) &&
				!key(`${doc.title} ${passage}`).includes(key(q))
			)
				return [];
			// A field name alone may also describe unrelated work (e.g. acoustic scattering).
			if (
				q === "Rayleigh scattering" &&
				!/\b(blue|sky|sunlight|daylight|sunset|sunrise)\b/i.test(passage)
			)
				return [];
			if (
				q === "history of printing" &&
				!/\b(printing press|books?|movable type|typography|gutenberg|woodblock)\b/i.test(
					passage,
				)
			)
				return [];
			return [
				{
					...doc,
					text: passage,
					score:
						title +
						body +
						(pos >= 0 ? 1 : 0) +
						(key(doc.title) === key(q) ? 1 : 0),
					retrievedAt: new Date().toISOString(),
				},
			];
		})
		.sort((a, b) => b.score - a.score);
}
export function independent(a, b) {
	if (
		!a?.origin ||
		!b?.origin ||
		key(a.origin) === key(b.origin) ||
		a.url === b.url ||
		key(a.title) === key(b.title)
	)
		return false;
	if (a.doi && b.doi && a.doi === b.doi) return false;
	if (a.author && b.author && key(a.author) === key(b.author)) return false;
	if (a.journal && b.journal && key(a.journal) === key(b.journal)) return false;
	const short = a.text.length <= b.text.length ? a : b;
	return overlap(words(short.text), short === a ? b.text : a.text) < 0.88;
}
export async function sourcesFor(topic, fetcher = fetch) {
	const q = termsFor(topic);
	if (!q) return [];
	let pages = [];
	const concepts = {
		"Rayleigh scattering": "Tán xạ Rayleigh",
		"Earth rotation": "Sự tự quay của Trái Đất",
		"solar eclipse": "Nhật thực",
		"lunar eclipse": "Nguyệt thực",
		"climate change": "Biến đổi khí hậu",
		dreaming: "Giấc mơ",
	};
	const english = englishTerms(q, []);
	const concept = Object.hasOwn(concepts, english)
		? concepts[english]
		: undefined;
	for (const term of new Set([
		q,
		concept ?? q.split(" ").slice(0, 3).join(" "),
	])) {
		try {
			pages = rank(await wiki(fetcher, term), term === concept ? concept : q);
		} catch {
			break;
		}
		if (pages.length) break;
	}
	const en = englishTerms(q, pages) || q;
	const space =
		/\b(earth|sun|sky|rayleigh|astronomy|eclipse|universe|planet|black hole|galaxy|moon|space|solar|climate|mars|star)\b/i.test(
			en,
		);
	const domain = topicRoute("knowledge@1", q).domain;
	const biomedical =
		domain === "psychology" ||
		/sức khỏe|bệnh|giấc ngủ|tế bào|sinh học|hội chứng|não bộ|y học|dinh dưỡng|động vật|thực vật|\b(mandela effect|dreaming|memory|cognitive|psychology|health|medical|sleep|brain|cancer|biology|neural|syndrome|anxiety|stress|genetic|disease|cell|virus|metabolism|nutrition|immune|diabetes|bacteria)\b/iu.test(
			`${q} ${en}`,
		);
	const providers = space
		? [nasa, crossref]
		: biomedical
			? [europePMC, crossref]
			: [crossref];
	const unavailable = [];
	const lists = await Promise.all(
		providers.map(async (provider) => {
			try {
				return rank(await provider(fetcher, en), en);
			} catch {
				unavailable.push(provider);
				return [];
			}
		}),
	);
	const chosen = [];
	function add(doc) {
		if (chosen.length >= 3 || !chosen.every((x) => independent(doc, x)))
			return false;
		chosen.push(doc);
		return true;
	}
	for (const list of lists) list.some(add);
	if (pages.length) pages.some(add);
	for (const doc of lists.flat().sort((a, b) => b.score - a.score)) add(doc);
	if (chosen.length < 2 && unavailable.length) {
		// One bounded retry of unavailable public indexes, never an AI call.
		const recovered = await Promise.all(
			unavailable.map(async (provider) => {
				try {
					return rank(await provider(fetcher, en), en);
				} catch {
					return [];
				}
			}),
		);
		for (const list of recovered) list.some(add);
		for (const doc of recovered.flat()) add(doc);
	}
	return chosen;
}
