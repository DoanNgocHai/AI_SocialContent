import { createHash } from "node:crypto";

export function checksum(bytes: Uint8Array) {
	return createHash("sha256").update(bytes).digest("hex");
}
export function sceneDigest(scene: {
	subtitle: string;
	image: Uint8Array;
	voice: Uint8Array;
	imageSource: string;
	voiceSource: string;
	motion?: Uint8Array | null;
}) {
	return createHash("sha256")
		.update(
			JSON.stringify([
				"vertical-v1",
				10000,
				scene.subtitle,
				scene.imageSource,
				scene.voiceSource,
				checksum(scene.image),
				checksum(scene.voice),
				...(scene.motion ? [checksum(scene.motion)] : []),
			]),
		)
		.digest("hex");
}
