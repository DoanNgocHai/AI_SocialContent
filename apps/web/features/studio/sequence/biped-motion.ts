export type XY = [number, number];
export const jointNames = [
	"Thân",
	"Cổ",
	"Vai trái màn hình",
	"Khuỷu trái",
	"Vai phải màn hình",
	"Khuỷu phải",
	"Hông trái",
	"Hông phải",
	"Gốc đuôi",
];
export type Rig = { version: 1; points: XY[] };
type C = CanvasRenderingContext2D;
const rad = Math.PI / 180;
export function samplePose(seconds: number, scale = 1) {
	if (!Number.isFinite(scale) || scale <= 0)
		throw new RangeError("Invalid biped scale");
	const t = ((seconds % 6) + 6) % 6;
	const phase = (Math.PI * t) / 3;
	function ease(a: number, b: number) {
		const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
		return x * x * x * (10 + x * (-15 + 6 * x));
	}
	const hold = (a: number, b: number, d: number, e: number) =>
		ease(a, b) - ease(d, e);
	const notice = hold(0.06, 0.45, 0.72, 1.2);
	const prep = hold(0.52, 0.87, 0.89, 1.17);
	const lift = hold(0.84, 1.56, 3.24, 4.14);
	const fold = hold(0.97, 1.58, 3.13, 4.02);
	const reach = hold(1.14, 1.66, 3.18, 3.8);
	const settle = hold(3.78, 4.18, 4.2, 4.6);
	const nod = hold(4.1, 4.53, 4.56, 5.1);
	const breath = Math.sin(phase * 2 - 0.55);
	const sway = hold(0.83, 1.7, 3.26, 4.36);
	const tilt = hold(0.94, 1.84, 3.12, 4.21);
	const smile = hold(0.62, 1.44, 3.14, 4.36);
	const wag = (delay: number) => {
		const k = (a: number, b: number) => ease(a + delay, b + delay);
		return (
			k(1.39, 1.78) -
			1.9 * k(1.78, 2.12) +
			1.72 * k(2.12, 2.51) -
			1.39 * k(2.51, 2.91) +
			0.57 * k(2.91, 3.31)
		);
	};
	const blink = (a: number) => hold(a, a + 0.083, a + 0.125, a + 0.26);
	return {
		angles: [
			-2.8 * sway + 1.15 * prep + 0.5 * settle + 0.28 * breath,
			3.8 * notice -
				5 * tilt +
				0.95 * wag(0.16) +
				3 * nod +
				0.7 * Math.sin(phase - 0.3),
			-2 + 3 * lift + 1.1 * breath,
			-15 - 5 * lift,
			5 * prep - 76 * lift - 2 * wag(-0.06) + 3.8 * settle,
			-8 - 65 * fold - 11 * wag(0) + 3 * settle,
			0,
			0,
			6 * Math.sin(phase * 2 - 0.55) + 6 * lift,
		],
		blink: Math.max(blink(0.6), blink(4.37), blink(3.04)),
		smile,
		breath,
		look:
			scale *
			(3.6 * hold(0.03, 0.2, 0.52, 0.8) - 1.1 * hold(3.86, 4.12, 4.72, 5.17)),
		down: scale * (2.2 * nod - 1.6 * notice),
		brow: scale * (3 * notice + 2.7 * smile - 1.6 * nod),
		arm: reach,
		wrist: -12 * reach - 12 * wag(0.09),
		shift:
			scale * (4 * prep - 3.7 * sway + 2.7 * settle + 4.3 * nod - 1.3 * breath),
		scarf: 4 * wag(0.17) + 4 * lift + 2 * Math.sin(2 * phase - 0.85),
		tail:
			scale *
			(13 * Math.sin(2 * phase - 1.1) + 6 * Math.sin(phase + 0.45) + 8 * lift),
		twitch: hold(0.19, 0.31, 0.32, 0.6) - 0.6 * hold(3.8, 3.95, 4, 4.24),
	};
}
export type Pose = ReturnType<typeof samplePose> & {
	speech?: { opening: number; spread: number; x: number; y: number };
};
export type Layer = (index: number) => void;
// Layers 2 and 4 draw continuous arms using both joint angles. 9 and 10 are optional clothing passes.
export function skeleton(c: C, rig: Rig, pose: Pose, paint: Layer) {
	if (rig.points.length !== 8 && rig.points.length !== 9)
		throw new RangeError("Expected 8 biped joints and an optional tail");
	const positions: XY[] = [];
	function joint(i: number, draw: () => void) {
		const [x, y] = rig.points[i];
		c.save();
		c.translate(x, y);
		const p = c.getTransform();
		positions[i] = [p.e, p.f];
		c.rotate(pose.angles[i] * rad);
		c.translate(-x, -y);
		draw();
		c.restore();
	}
	if (rig.points[8]) joint(8, () => paint(8));
	joint(6, () => paint(6));
	joint(7, () => paint(7));
	joint(0, () => {
		c.translate(0, pose.shift);
		paint(0);
		paint(9);
		for (const i of [2, 4]) {
			joint(i, () => joint(i + 1, () => {}));
			paint(i);
		}
		paint(10);
		joint(1, () => paint(1));
	});
	return positions;
}

export const actions = {
	wave: "Vẫy tay",
	blink: "Chớp mắt",
	tilt: "Nghiêng đầu",
	raise: "Giơ tay",
	point: "Chỉ hướng",
	rest: "Tư thế gốc",
};
export type Action = keyof typeof actions;
export function motion(action: Action, seconds: number, scale = 1): Pose {
	const p = samplePose(seconds, scale);
	if (action === "wave") return p;
	const rest = action === "rest";
	const tilt = action === "tilt";
	const arm = action === "raise" || action === "point";
	const t = ((seconds % 6) + 6) % 6;
	const ramp = (start: number, end: number) => {
		const x = Math.max(0, Math.min(1, (t - start) / (end - start)));
		return x * x * x * (10 + x * (-15 + 6 * x));
	};
	const lift = ramp(0.76, 1.62) - ramp(3.35, 4.27);
	const bend = ramp(0.94, 1.75) - ramp(3.2, 4.1);
	const point = action === "point";
	const angles = p.angles.map(() => 0);
	if (arm) {
		angles[0] = p.angles[0];
		angles[4] = (point ? -68 : -80) * lift;
		angles[5] = (point ? -20 : -73) * bend;
	}
	if (tilt) angles[1] = p.angles[1] * 1.65;
	return {
		...p,
		angles,
		blink: rest ? 0 : p.blink,
		look: tilt ? p.look : 0,
		down: tilt ? p.down : 0,
		brow: tilt ? p.brow : 0,
		smile: tilt ? p.smile : 0,
		breath: 0,
		shift: arm ? p.shift : 0,
		arm: arm ? bend : 0,
		wrist: arm ? -12 * bend : 0,
		scarf: arm ? lift * 4 : 0,
		tail: 0,
		twitch: tilt ? p.twitch : 0,
	};
}
export function validPoints(value: Rig, model: Rig, range: number) {
	return (
		value?.version === 1 &&
		Array.isArray(value.points) &&
		value.points.length === model.points.length &&
		value.points.every(
			(p, i) =>
				Array.isArray(p) &&
				p.length === 2 &&
				p.every(
					(v, k) =>
						Number.isInteger(v) && Math.abs(v - model.points[i][k]) <= range,
				),
		)
	);
}
