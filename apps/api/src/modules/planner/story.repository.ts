import {
	ConflictException,
	NotFoundException,
	UnprocessableEntityException,
} from "@nestjs/common";
import { type FilmScene, FilmView } from "@ns/contracts";
import { checksum, type Prisma, sceneDigest } from "@ns/database";

// Only the browser's portrait baseline JPEG format is accepted.
function portrait(bytes: Buffer) {
	if (
		bytes.readUInt16BE(0) !== 0xffd8 ||
		bytes.readUInt16BE(bytes.length - 2) !== 0xffd9
	)
		return false;
	for (let pos = 2; pos + 10 < bytes.length; ) {
		if (bytes[pos] !== 255) return false;
		const tag = bytes[pos + 1],
			size = bytes.readUInt16BE(pos + 2);
		if (size < 2 || pos + 2 + size > bytes.length) return false;
		if (tag === 192)
			return (
				bytes[pos + 4] === 8 &&
				bytes.readUInt16BE(pos + 5) === 1280 &&
				bytes.readUInt16BE(pos + 7) === 720
			);
		if (tag === 218) return false;
		pos += 2 + size;
	}
	return false;
}
type Key = { workspaceId: string; itemId: string };
export async function saveScenes(
	tx: Prisma.TransactionClient,
	key: Key,
	grantedBy: string,
	scenes: FilmScene[],
	previous: string[],
	staged: (slot: number) => Promise<Buffer | null>,
) {
	const rows = [];
	for (const [slot, input] of scenes.entries()) {
		let motion: Uint8Array<ArrayBuffer> | null = null;
		if (input.motionHash) {
			const draft = await staged(slot);
			if (draft && checksum(draft) === input.motionHash)
				motion = new Uint8Array(draft);
			else if (previous[slot]) {
				const old = await tx.storyScene.findUnique({
					where: {
						workspaceId_itemId_digest: { ...key, digest: previous[slot] },
					},
					select: { motion: true },
				});
				motion = old?.motion ?? null;
			}
			if (!motion || checksum(motion) !== input.motionHash)
				throw new UnprocessableEntityException();
		}
		const { subtitle, imageSource, voiceSource } = input;
		const image = Buffer.from(input.image, "base64"),
			voice = Buffer.from(input.voice, "base64");
		if (
			image.length < 100 ||
			image.length > 240000 ||
			!portrait(image) ||
			voice.length < 3200 ||
			voice.length > 320000 ||
			voice.length % 2
		)
			throw new UnprocessableEntityException();
		const data = {
			...key,
			motion,
			subtitle,
			imageSource,
			voiceSource,
			image,
			voice,
			grantedBy,
		};
		rows.push({ ...data, digest: sceneDigest(data) });
	}
	await tx.storyScene.createMany({ data: rows, skipDuplicates: true });
	return rows.map((row) => row.digest);
}

export async function loadScenes(
	tx: Prisma.TransactionClient,
	key: Key,
	sceneKeys: string[],
) {
	if (sceneKeys.length !== 6) throw new NotFoundException();
	const rows = await tx.storyScene.findMany({
		where: { ...key, digest: { in: sceneKeys } },
		select: {
			digest: true,
			image: true,
			motion: true,
			voice: true,
			imageSource: true,
			voiceSource: true,
			subtitle: true,
		},
	});
	return FilmView.parse({
		scenes: sceneKeys.map((digest) => {
			const row = rows.find((x) => x.digest === digest);
			if (!row || sceneDigest(row) !== digest) throw new ConflictException();
			return {
				subtitle: row.subtitle,
				...(row.motion
					? {
							motionHash: checksum(row.motion),
							motion: Buffer.from(row.motion).toString("base64"),
						}
					: {}),
				imageSource: row.imageSource,
				voiceSource: row.voiceSource,
				image: Buffer.from(row.image).toString("base64"),
				voice: Buffer.from(row.voice).toString("base64"),
			};
		}),
	});
}
