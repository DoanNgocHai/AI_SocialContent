// Omni Flash 1.2, 360p, one output. Studio imports clips up to 10s.
// https://support.google.com/flow/answer/16526234
export type ClipMode = "free" | "fit";
export function estimateOmni(durations: number[]) {
	let held = 0;
	const seconds = durations.map((ms) => {
		if (!Number.isSafeInteger(ms) || ms <= 0)
			throw Error("Thời lượng khung không hợp lệ.");
		const length = Math.min(10, Math.max(3, Math.ceil(ms / 1000)));
		if (ms > length * 1000) held++;
		return length;
	});
	const total = seconds.reduce((sum, n) => sum + n, 0);
	return { seconds, total, held };
}
export type ApprovedOmni = {
	id: string;
	seconds: number[];
	total: number;
	confirmed: true;
};
