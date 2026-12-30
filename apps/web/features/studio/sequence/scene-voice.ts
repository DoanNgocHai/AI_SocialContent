import { BoardVoice, type SequenceShot } from "@ns/contracts";
import { request } from "../../../lib/api";
export async function sceneVoice(
	apiBase: string,
	path: string,
	shot: SequenceShot,
	signal: AbortSignal,
) {
	if (!shot.voiceDigest) throw Error("Chưa có giọng đọc.");
	const raw = await request(
		apiBase,
		path + "/voice/" + shot.voiceDigest,
		{ signal },
		30000,
	);
	const bytes = Uint8Array.from(atob(BoardVoice.parse(raw).data), (s) =>
		s.charCodeAt(0),
	);
	const digest = Array.from(
		new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
		(n) => n.toString(16).padStart(2, "0"),
	).join("");
	if (
		digest !== shot.voiceDigest ||
		Math.ceil(bytes.length / 32) !== shot.durationMs ||
		bytes.length % 2
	)
		throw Error("Bản thu không khớp với khung. Hãy tải lại.");
	return bytes;
}
