import type { SeriesProfile } from "@ns/contracts";
import { verifiedBytes } from "./image-queue";
import { tepDigest } from "./tep-catalog";
export const tep = {
	curious: true,
	name: "Tép khám phá",
	cast: "Tò mò, hài hước, thích tự thử trước khi kết luận.",
	setting:
		"Sân thượng có mái hiên sọc san hô và kem, bàn gỗ sáng. Qua kính lúp chuyển sang thế giới vi mô rồi trở về điểm xuất phát.",
	look: "Original 2D cartoon, rounded silhouettes, navy outlines, mint and coral palette, flat shadows, expressive eyes.",
	characters: [
		{
			name: "Tép",
			appearance:
				"Tắc kè xanh bạc hà, đầu tròn, mắt to, đuôi cuộn, ba chấm má, ngón chân tròn.",
			wardrobe:
				"Kính tròn vàng, khăn cam, túi da nâu đeo chéo có khóa hình sao vàng bốn cánh.",
		},
	],
} as const;
export function curiousProfile(): SeriesProfile {
	return {
		...tep,
		characters: [{ ...tep.characters[0], id: crypto.randomUUID() }],
	};
}
export async function portraitData() {
	const res = await fetch("/studio/tep-portrait.jpg", { redirect: "error" });
	if (!res.ok) throw Error("Không tải được ảnh Tép.");
	const bytes = new Uint8Array(await res.arrayBuffer());
	const data = btoa(Array.from(bytes, (n) => String.fromCharCode(n)).join(""));
	await verifiedBytes(data, tepDigest);
	return data;
}
