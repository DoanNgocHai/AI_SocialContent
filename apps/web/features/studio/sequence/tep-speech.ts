// Estimate syllable boundaries from quiet frames while keeping Vietnamese
// narration in order. PCM is signed 16-bit mono at 16 kHz.
const clamp = (n: number) => Math.max(0, Math.min(1, n));

function syllables(
	energy: number[],
	words: string[],
	breaks: boolean[],
	fps: number,
) {
	const timing = energy.map(() => ({ word: "", first: false, last: false }));
	const active = energy.flatMap((e, i) => (e > 0.035 ? [i] : []));
	const n = active.length;
	if (!words.length || n < 2 * words.length) return timing;
	const span = n / words.length;
	let costs = Array(n + 1).fill(Infinity);
	costs[0] = 0;
	const paths: number[][] = [];
	for (let w = 0; w < words.length; w++) {
		const next = Array(n + 1).fill(Infinity),
			prev = Array(n + 1).fill(-1);
		for (let end = 2 * (w + 1); end <= n - 2 * (words.length - w - 1); end++) {
			const a = active[end - 1],
				b = active[end];
			const valley =
				end === n || b > a + 1 ? 0 : Math.min(energy[a], energy[b]);
			// A pause between clauses is a stronger boundary than a brief
			// consonant closure. Use energy alone when punctuation is absent.
			const gap = end === n ? 0 : (b - a - 1) / fps;
			const pause = clamp((gap - 0.16) / 0.16);
			const bonus = pause * (breaks[w] ? 3.5 : 0);
			for (
				let start = Math.max(2 * w, end - Math.ceil(3 * span));
				start <= end - 2;
				start++
			) {
				const cost =
					costs[start] +
					((end - start) / span - 1) ** 2 +
					valley * 0.85 -
					bonus;
				if (cost < next[end]) {
					next[end] = cost;
					prev[end] = start;
				}
			}
		}
		paths.push(prev);
		costs = next;
	}
	let end = n;
	for (let i = words.length - 1; i >= 0; i--) {
		const start = paths[i][end];
		for (let j = start; j < end; j++)
			timing[active[j]] = {
				word: words[i],
				first: j === start,
				last: j === end - 1,
			};
		end = start;
	}
	return timing;
}

export function speechTiming(
	bytes: Uint8Array,
	frames: number,
	fps: number,
	text: string,
) {
	const pcm = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	const rms = Array.from({ length: frames }, (_, k) => {
		const a = Math.floor((k * 16000) / fps),
			b = Math.min(Math.floor(((k + 1) * 16000) / fps), bytes.length / 2);
		let power = 0;
		for (let i = a; i < b; i++)
			power += (pcm.getInt16(i * 2, true) / 32768) ** 2;
		return Math.sqrt(power / Math.max(1, b - a));
	});
	const sorted = [...rms].sort((a, b) => a - b);
	const ref = Math.max(0.045, sorted[Math.floor(frames * 0.9)] ?? 0);
	const noise = Math.max(0.006, ref * 0.045);
	const energy = rms.map((x) => clamp((x - noise) / ref));
	const tokens =
		text
			.toLowerCase()
			.normalize("NFC")
			.replace(/[ưừứửữựơờớởỡợ]/gu, "a")
			.normalize("NFD")
			.replace(/\p{M}/gu, "")
			.match(/[a-zđ]+[,.!?;:…]*/gu) ?? [];
	const words = tokens.map((t) => t.replace(/[^a-zđ]+$/u, ""));
	const breaks = tokens.map((t, i) => t.length > words[i].length);
	return { energy, timing: syllables(energy, words, breaks, fps) };
}

export function speechMotion(
	bytes: Uint8Array,
	frames: number,
	fps: number,
	text: string,
) {
	const { energy, timing } = speechTiming(bytes, frames, fps, text);
	let jaw = 0,
		spread = 0,
		accent = 0,
		nod = 0;
	return energy.map((e, k) => {
		const { word, first, last } = timing[k];
		const vowel = word.replace(/^qu/, "").match(/[aeiouy]+/)?.[0] ?? "";
		const closed =
			(first && /^(m|b|p(?!h))/.test(word)) || (last && /[mp]$/.test(word));
		const shape = vowel.includes("a")
			? 0
			: /[ou]/.test(vowel)
				? -1
				: /[iey]/.test(vowel)
					? 1
					: 0;
		const target = closed ? 0 : Math.sqrt(e) * (1 - 0.3 * Math.abs(shape));
		jaw += (target - jaw) * (closed ? 1 : target > jaw ? 0.82 : 0.63);
		spread += (shape - spread) * 0.62;
		// A broad emphasis moves the head once, without bobbing on every syllable.
		accent += ((e > 0.68 ? e : 0) - accent) * 0.26;
		nod += (accent - nod) * 0.24;
		return { opening: jaw < 0.045 ? 0 : jaw, spread, nod };
	});
}
