import {
	jointNames,
	type Pose,
	type Rig,
	skeleton,
	validPoints,
	type XY,
} from "./biped-motion";

const w = 384,
	h = 455;
function surface() {
	const canvas = document.createElement("canvas");
	canvas.width = w;
	canvas.height = h;
	return canvas.getContext("2d", { willReadFrequently: true })!;
}
type Row = [number, number][];
const middle = ([a, b]: number[]) => Math.round((a + b) / 2);
const error =
	"Cần ô đầu chính diện trên nền trơn, thấy rõ cổ, hai chân và khoảng trống giữa tay với thân.";
export async function frontModel(sheet: Blob) {
	const image = await createImageBitmap(sheet);
	const c = surface();
	try {
		if (
			image.width < 360 ||
			image.height < 640 ||
			Math.abs(image.width / image.height - 9 / 16) > 0.04
		)
			throw Error(error);
		c.drawImage(image, 0, 0, image.width / 2, image.height / 3, 0, 0, w, h);
	} finally {
		image.close();
	}
	const pixels = c.getImageData(0, 0, w, h);
	const d = pixels.data;
	const bg = [...d.slice(0, 3)];
	const mask = new Uint8Array(w * h);
	const rows: Row[] = [];
	const runs = (y: number) => {
		const row: Row = [];
		let start = -1;
		for (let x = 0; x <= w; x++) {
			if (x < w && mask[y * w + x]) {
				if (start < 0) start = x;
			} else if (start >= 0) {
				if (x - start >= 3) row.push([start, x - 1]);
				start = -1;
			}
		}
		return row;
	};
	let top = h,
		bottom = 0;
	for (let y = 0; y < h; y++) {
		for (let x = 0; x < w; x++) {
			const i = y * w + x,
				k = i * 4;
			if (
				d[k + 3] > 100 &&
				(d[3] < 100 ||
					Math.max(...bg.map((v, j) => Math.abs(v - d[k + j]))) > 35)
			)
				mask[i] = 1;
		}
		const row = runs(y);
		rows.push(row);
		if (row.length && row.at(-1)![1] - row[0][0] > 16) {
			top = Math.min(top, y);
			bottom = y;
		}
	}
	const height = bottom - top;
	if (height < h * 0.52 || top < 2 || bottom >= h - 2) throw Error(error);
	const at = (t: number) => Math.round(top + height * t);
	const bands = (a: number, b: number, count: number) => {
		const list: number[] = [];
		for (let y = at(a); y <= at(b); y++) {
			const r = rows[y];
			if (
				r.length === count &&
				r.every(([l, u], i) => u - l >= 7 && (!i || l - r[i - 1][1] >= 4))
			)
				list.push(y);
		}
		if (list.length < height * 0.045) throw Error(error);
		return list;
	};
	const feet = bands(0.85, 0.98, 2),
		legs = rows[feet[Math.floor(feet.length / 2)]];
	const gaps = bands(0.48, 0.78, 3);
	const parts = rows[gaps[Math.floor(gaps.length / 2)]];
	const center = middle(parts[1]);
	if (center <= middle(legs[0]) || center >= middle(legs[1]))
		throw Error(error);
	let neck = 0,
		min = w;
	for (let y = at(0.24); y < gaps[0] - 4; y++) {
		const r = rows[y];
		if (r.length !== 1) continue;
		const span = r[0][1] - r[0][0];
		if (span < min && span > 9) {
			min = span;
			neck = y;
		}
	}
	if (!neck || min > parts[1][1] - parts[1][0]) throw Error(error);
	const shoulder = Math.round((neck + gaps[0]) / 2);
	const mid = Math.round((shoulder + gaps[gaps.length - 1]) / 2);
	const hip = feet[0] - Math.round(0.035 * height);
	const eyeY = Math.round(top + (neck - top) * 0.54);
	const eye = (sign: number): XY => {
		let best = -1,
			x0 = center + sign * Math.round(0.11 * height),
			y0 = eyeY;
		for (
			let y = eyeY - Math.round(0.06 * height);
			y <= eyeY + 0.06 * height;
			y++
		) {
			for (let dx = Math.round(0.04 * height); dx < 0.18 * height; dx++) {
				const x = center + dx * sign;
				if (x < 8 || x > w - 9) continue;
				let score = 0;
				for (let v = -6; v <= 6; v += 2)
					for (let u = -6; u <= 6; u += 2) {
						const k = ((y + v) * w + x + u) * 4;
						if (d[k] + d[k + 1] + d[k + 2] < 300 && d[k + 3] > 100) score++;
					}
				score -=
					0.15 * Math.abs(y - eyeY) + 0.09 * Math.abs(dx - height * 0.11);
				if (score > best) {
					best = score;
					x0 = x;
					y0 = y;
				}
			}
		}
		return [x0, y0];
	};
	const model: Rig = {
		version: 1,
		points: [
			[center, hip],
			[middle(rows[neck][0]), neck],
			[middle(parts[0]), shoulder],
			[middle(parts[0]), mid],
			[middle(parts[2]), shoulder],
			[middle(parts[2]), mid],
			[middle(legs[0]), hip],
			[middle(legs[1]), hip],
			eye(-1),
			eye(1),
		],
	};
	// Remove only the outside background. Enclosed white areas such as eyes stay opaque.
	const queue = [0];
	mask[0] = 2;
	for (let i = 0; i < queue.length; i++) {
		const p = queue[i];
		d[4 * p + 3] = 0;
		for (const q of [p - w, p + w, p - 1, p + 1])
			if (mask[q] === 0) {
				mask[q] = 2;
				queue.push(q);
			}
	}
	c.putImageData(pixels, 0, 0);
	const radius = Math.max(6, Math.round(height * 0.03));
	const cuts = rows.map((row, y) => {
		// Follow the inner edge of each arm even where a glove is wider than the sleeve.
		const [a, b, c] =
			row.length === 3 &&
			y >= shoulder &&
			y < hip &&
			row[1][0] < center &&
			row[1][1] > center
				? row
				: parts;
		return [Math.ceil((a[1] + b[0]) / 2), Math.ceil((b[1] + c[0]) / 2)];
	});
	const limit = 32;
	function valid(r: Rig) {
		if (!validPoints(r, model, limit)) return false;
		const [body, n, l, a, right, b, lh, rh, le, re] = r.points;
		return (
			r.points.every(([x, y]) => x > 0 && x < w && y > 0 && y < h) &&
			n[1] < Math.min(l[1], right[1]) &&
			l[1] < a[1] &&
			right[1] < b[1] &&
			Math.max(a[1], b[1]) < body[1] &&
			lh[0] < rh[0] &&
			le[0] < re[0] &&
			Math.max(le[1], re[1]) < n[1] &&
			l[0] < body[0] &&
			right[0] > body[0]
		);
	}
	if (!valid(model)) throw Error(error);
	return {
		model,
		valid,
		limit,
		scale: height / 324,
		names: [
			...jointNames.slice(0, 8),
			"Mắt trái màn hình",
			"Mắt phải màn hình",
		],
		prepare: (rig: Rig) => layers(c, rig, cuts, radius, model),
	};
}

type C = CanvasRenderingContext2D;
function layers(
	src: C,
	rig: Rig,
	cuts: number[][],
	radius: number,
	model: Rig,
) {
	const points = rig.points;
	const [body, neck, left, el, right, er, lh, rh] = points;
	const split = middle([lh[0], rh[0]]);
	const hip = body[1];
	const cut = (index: number, y: number) => {
		const [x0, y0] = points[index],
			[x1, y1] = points[index + 1];
		const dx = (x1 - x0) * Math.min(1, Math.max(0, (y - y0) / (y1 - y0)));
		return Math.round(
			x0 + dx + (cuts[y][index === 2 ? 0 : 1] - model.points[index][0]),
		);
	};
	const buffers = Array.from({ length: 8 }, () => surface());
	const img = src.getImageData(0, 0, w, h);
	const tiles = buffers.map((c) => c.createImageData(w, h));
	for (let y = 0; y < h; y++) {
		const l = cut(2, y),
			r = cut(4, y);
		for (let x = 0; x < w; x++) {
			const k = 4 * (y * w + x);
			if (!img.data[k + 3]) continue;
			const id =
				y < neck[1]
					? 1
					: y >= hip
						? x < split
							? 6
							: 7
						: x < l && y >= left[1] - radius
							? y < el[1]
								? 2
								: 3
							: x >= r && y >= right[1] - radius
								? y < er[1]
									? 4
									: 5
								: 0;
			tiles[id].data.set(img.data.subarray(k, k + 4), k);
		}
	}
	buffers.forEach((c, i) => {
		c.putImageData(tiles[i], 0, 0);
	});
	function color([x, y]: XY) {
		const pixel = src.getImageData(x, y, 1, 1).data;
		return pixel[3]
			? "rgb(" + pixel[0] + "," + pixel[1] + "," + pixel[2] + ")"
			: "transparent";
	}
	// Extend the hidden ends underneath each moving joint using the local fill.
	function cap(id: number, [x, y]: XY, r: number, sample: XY) {
		const ctx = buffers[id];
		ctx.globalCompositeOperation = "destination-over";
		ctx.fillStyle = color(sample);
		ctx.beginPath();
		ctx.arc(x, y, r, 0, Math.PI * 2);
		ctx.fill();
		ctx.globalCompositeOperation = "source-over";
	}
	cap(0, neck, radius, [neck[0], neck[1] + 3]);
	for (const i of [2, 4]) {
		const a = points[i],
			b = points[i + 1];
		// Continue the shoulder bridge beneath the raised upper arm.
		const bridge = buffers[0];
		const seam = cut(i, a[1]);
		bridge.save();
		bridge.globalCompositeOperation = "destination-over";
		for (let y = a[1] - radius; y <= a[1] + radius; y++) {
			const x = seam + (i === 2 ? 1 : -2);
			if ((seam - a[0]) * (i === 2 ? 1 : -1) > 0)
				bridge.drawImage(
					src.canvas,
					x,
					y,
					1,
					1,
					Math.min(a[0], seam) - 1,
					y,
					Math.abs(seam - a[0]) + 2,
					1,
				);
		}
		bridge.restore();
		cap(0, a, radius, [a[0], a[1] + 3]);
		cap(i, b, radius * 1.1, [b[0], b[1] - 4]);
		cap(i + 1, b, radius * 1.1, [b[0], b[1] + 4]);
	}
	for (const i of [6, 7])
		cap(i, points[i], radius * 1.22, [points[i][0], hip + 3]);
	// Continue the torso behind the hip seam so breathing cannot expose the background.
	buffers[0].drawImage(buffers[0].canvas, 0, hip - 2, w, 2, 0, hip, w, 6);
	const eyes = points
		.slice(8)
		.map(([x, y]) => ({ x, y, fill: color([x, y + radius + 3]) }));
	return (c: C, pose: Pose, active: number) => {
		const scale = Math.min(c.canvas.width / 560, c.canvas.height / 510);
		c.save();
		c.fillStyle = "#fff8eb";
		c.fillRect(0, 0, c.canvas.width, c.canvas.height);
		c.translate(
			(c.canvas.width - w * scale) / 2,
			(c.canvas.height - h * scale) / 2,
		);
		c.scale(scale, scale);
		const markers: XY[] = [];
		function mark(i: number) {
			const p = c
				.getTransform()
				.transformPoint({ x: points[i][0], y: points[i][1] });
			markers[i] = [p.x, p.y];
		}
		function pivot(i: number) {
			const [x, y] = points[i];
			mark(i);
			c.translate(x, y);
			c.rotate((pose.angles[i] * Math.PI) / 180);
			c.translate(-x, -y);
		}
		const paint = (i: number) => c.drawImage(buffers[i].canvas, 0, 0);
		skeleton(c, { version: 1, points: points.slice(0, 8) }, pose, (i) => {
			if (i === 9 || i === 10) return;
			if (i === 2 || i === 4) {
				c.save();
				pivot(i);
				paint(i);
				pivot(i + 1);
				paint(i + 1);
				c.restore();
				return;
			}
			mark(i);
			paint(i);
			if (i === 1) {
				mark(8);
				mark(9);
				if (pose.speech) {
					const { opening, spread, x, y } = pose.speech;
					const mx = (eyes[0].x + eyes[1].x) / 2 + x,
						my = (eyes[0].y + eyes[1].y) / 2 + radius * 1.55 + y;
					if (opening > 0) {
						c.save();
						c.translate(mx, my);
						c.beginPath();
						c.ellipse(
							0,
							0,
							radius * (1.05 + spread * 0.22),
							radius * (0.16 + opening * 0.75),
							0,
							0,
							Math.PI * 2,
						);
						c.fillStyle = "#742f46";
						c.fill();
						c.lineWidth = 2;
						c.strokeStyle = "#27283e";
						c.stroke();
						c.clip();
						c.fillStyle = "#f68a82";
						c.beginPath();
						c.ellipse(
							0,
							radius * 0.72,
							radius * 0.74,
							radius * 0.42,
							0,
							0,
							Math.PI * 2,
						);
						c.fill();
						c.restore();
					}
				}
				if (pose.blink > 0)
					for (const { x, y, fill } of eyes) {
						c.save();
						c.beginPath();
						c.ellipse(x, y, radius * 1.29, radius * 1.4, 0, 0, 2 * Math.PI);
						c.clip();
						const gap = radius * 1.4 * (1 - pose.blink);
						c.fillStyle = fill;
						c.fillRect(
							x - radius * 2,
							y - radius * 2,
							radius * 4,
							radius * 2 - gap,
						);
						c.fillRect(x - radius * 2, y + gap, radius * 4, radius * 2);
						if (pose.blink > 0.5) {
							c.strokeStyle = "#203143";
							c.lineWidth = 2.5;
							c.beginPath();
							c.moveTo(x - radius, y + gap);
							c.quadraticCurveTo(x, y + gap + 4, x + radius, y + gap);
							c.stroke();
						}
						c.restore();
					}
			}
		});
		c.restore();
		if (active >= 0)
			markers.forEach(([x, y], i) => {
				c.beginPath();
				c.arc(x, y, i === active ? 11 : 7, 0, Math.PI * 2);
				c.fillStyle = i === active ? "#ff5061" : "#90fbe1";
				c.fill();
				c.strokeStyle = "#233344";
				c.lineWidth = 2;
				c.stroke();
			});
		return markers;
	};
}
