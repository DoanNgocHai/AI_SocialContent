import {
	type Pose,
	type Rig,
	skeleton,
	validPoints,
	type XY,
} from "./biped-motion";

export {
	jointNames,
	type Layer,
	type Pose,
	type Rig,
	samplePose,
	skeleton,
	type XY,
} from "./biped-motion";
export const muop: Rig = {
	version: 1,
	points: [
		[180, 331],
		[181, 206],
		[119, 233],
		[97, 269],
		[243, 233],
		[265, 269],
		[148, 340],
		[214, 340],
		[123, 338],
	],
};
export const muopSheet =
	"d57a8f370cc97e100c76469876db31f56245de77113e86bd09930d2b8dd9dc8b";
export function validRig(value: Rig) {
	return validPoints(value, muop, 10);
}
type C = CanvasRenderingContext2D;
const rad = Math.PI / 180;
export function drawMuop(c: C, rig: Rig, pose: Pose, active = -1) {
	const ink = "#27283e",
		orange = "#fba954",
		tan = "#ffd398",
		stripe = "#d97c34",
		gold = "#ffdb5b",
		mint = "#88caab",
		teal = "#68ced4";
	const { width, height } = c.canvas;
	c.save();
	c.setTransform(1, 0, 0, 1, 0, 0);
	const bg = c.createLinearGradient(0, 0, 0, height);
	bg.addColorStop(0, "#fff9ed");
	bg.addColorStop(1, "#faecd4");
	c.fillStyle = bg;
	c.fillRect(0, 0, width, height);
	const scale = Math.min(width / 430, height / 470);
	c.translate(width / 2 - 180 * scale, height / 2 - 233 * scale);
	c.scale(scale, scale);
	c.lineJoin = "round";
	c.lineCap = "round";
	function path(
		d: string,
		color: string | CanvasGradient = "",
		line = 2.6,
		stroke = ink,
	) {
		const p = new Path2D(d);
		if (color) {
			c.fillStyle = color;
			c.fill(p);
		}
		if (line) {
			c.strokeStyle = stroke;
			c.lineWidth = line;
			c.stroke(p);
		}
	}
	function oval(
		x: number,
		y: number,
		rx: number,
		ry: number,
		color: string | CanvasGradient,
		line = 0,
	) {
		c.beginPath();
		c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
		c.fillStyle = color;
		c.fill();
		if (line) {
			c.strokeStyle = ink;
			c.lineWidth = line;
			c.stroke();
		}
	}
	function mirror(right: boolean, fn: () => void) {
		c.save();
		if (right) {
			c.translate(362, 0);
			c.scale(-1, 1);
		}
		fn();
		c.restore();
	}
	function rotate([x, y]: XY, [px, py]: XY, angle: number): XY {
		const a = angle * rad,
			cs = Math.cos(a),
			sn = Math.sin(a);
		return [
			px + (x - px) * cs - (y - py) * sn,
			py + (x - px) * sn + (y - py) * cs,
		];
	}
	function grad(
		x: number,
		y: number,
		x1: number,
		y1: number,
		...colors: string[]
	) {
		const g = c.createLinearGradient(x, y, x1, y1);
		colors.forEach((col, i) => {
			g.addColorStop(i / (colors.length - 1), col);
		});
		return g;
	}
	function clip(d: string, paint: () => void) {
		c.save();
		c.clip(new Path2D(d));
		paint();
		c.restore();
	}
	function band(d: string, w: number, color: string | CanvasGradient) {
		c.strokeStyle = color;
		c.lineWidth = w;
		c.stroke(new Path2D(d));
	}
	function arm(side: 2 | 4) {
		const right = side === 4;
		const pivot = rig.points[side],
			hinge = rig.points[side + 1];
		const a = pose.angles[side],
			b = pose.angles[side + 1];
		const [x, y] = rotate(muop.points[side], pivot, a);
		const [ex, ey] = rotate(hinge, pivot, a);
		const tip: XY = right ? [273, 304] : [113, 295];
		const [hx, hy] = rotate(rotate(tip, hinge, b), pivot, a);
		// Two rounded curves share a tangent through the elbow. One continuous outline covers both bones.
		const tube =
			"M" +
			x +
			" " +
			y +
			" Q" +
			((x + ex) / 2 + (right ? 3 : -4)) +
			" " +
			((y + ey) / 2 - 1) +
			" " +
			(ex * 0.78 + x * 0.22) +
			" " +
			(ey * 0.78 + y * 0.22) +
			" Q" +
			ex +
			" " +
			ey +
			" " +
			(ex * 0.68 + hx * 0.32) +
			" " +
			(ey * 0.68 + hy * 0.32) +
			" L" +
			hx +
			" " +
			hy;
		band(tube, 32, ink);
		band(
			tube,
			27.1,
			grad(ex - 10, ey - 7, ex + 10, ey + 5, "#ffbd69", orange, "#ee9343"),
		);
		const slope = Math.atan2(ey - y, ex - x);
		c.save();
		c.translate(x * 0.39 + ex * 0.61, y * 0.39 + ey * 0.61);
		c.rotate(slope);
		if (!right) c.scale(1, -1);
		path(
			"M-7 -13Q-3 -2 -5 5Q-10 -1 -12 -12Z M5 -13Q10 -6 10 0Q6 -2 2 -13Z",
			stripe,
			0,
		);
		c.restore();
		c.save();
		c.translate(hx, hy);
		c.rotate((right ? a + b - 12 + pose.wrist : a + b - 33) * rad);
		const open = right ? pose.arm : 0;
		c.scale(1 + 0.19 * open, 1 + 0.14 * open);
		path(
			"M-11 -8 Q-15 -6 -15 1 C-16 8 -13 15 -7 14 Q0 19 6 14 C13 15 17 7 15 1 Q15 -6 11 -8",
			tan,
			2.3,
		);
		path("M-13 -2Q-10 -9 -6 -7Q0 -12 7 -7Q12 -7 13 -2L11 6L-11 6Z", tan, 0);
		path("M-7 14Q-8 10 -7 8M6 14Q7 10 6 8", "", 1.5);
		if (open > 0) {
			c.save();
			c.globalAlpha = open;
			path("M-6 -2Q-5 -10 0 -7Q5 -10 6 -2Q4 5 0 3Q-5 5 -6 -2", "#da7a6a", 0);
			for (const offset of [-9, 0, 9])
				oval(offset, offset ? 5 : 8, 2.8, 3.4, "#e78372");
			c.restore();
		}
		c.restore();
	}
	function tail() {
		const y = 324 - pose.tail;
		const x = 52 + pose.tail * 0.28;
		const d = "M136 340 C106 367 66 382 " + x + " " + y;
		band(d, 33, ink);
		band(d, 28, grad(65, y, 80, 381, "#ffbf69", orange, "#da7139"));
		c.save();
		c.clip(new Path2D("M22 278H137V395H22Z"));
		for (const [t, r] of [
			[0.37, 1],
			[0.61, 0.8],
			[0.8, 0.9],
			[0.98, 1],
		]) {
			const curve = (s: number): XY => {
				const u = 1 - s;
				return [
					136 * u ** 3 + 318 * s * u * u + 198 * u * s * s + x * s ** 3,
					340 * u ** 3 + 1101 * s * u * u + 1146 * u * s * s + y * s ** 3,
				];
			};
			const [ax, ay] = curve(t),
				[bx, by] = curve(t + 0.01);
			c.save();
			c.translate(ax, ay);
			c.rotate(Math.atan2(by - ay, bx - ax));
			if (t > 0.9) {
				oval(1, 0, 13.6, 13.6, tan);
				path("M0 -13L-10 -11L-6 -6L-13 -2L-9 3L-12 6L-6 12L1 13Z", tan, 0);
			} else {
				c.scale(r, 1);
				path("M-6 -14L5 -14L3 -4L6 -2L2 8L-1 4L-3 9L-4 -3Z", stripe, 0);
			}
			c.restore();
		}
		c.restore();
	}
	function face() {
		const head =
			"M112 133Q115 120 121 112C134 84 223 84 241 112Q247 119 250 133L261 168L257 167Q257 174 260 179L255 177Q231 218 181 219Q130 218 106 177L102 180L105 167L101 169Z";
		const coat = grad(
			181,
			90,
			181,
			216,
			"#ffbd71",
			"#ffa74f",
			"#f49a45",
			"#d67c40",
		);
		path(head, coat, 2.7);
		clip(head, () => {
			oval(
				181,
				187,
				46,
				25,
				grad(180, 165, 180, 215, "#ffe1ac", tan, "#ffcf90"),
			);
			path(
				"M156 93Q166 113 168 112L168 90 M174 89Q182 144 190 89 M195 90Q193 133 208 93",
				stripe,
				0,
			);
			for (const r of [false, true])
				mirror(r, () => {
					path(
						"M100 151Q124 154 130 160L111 164L115 167L102 169ZM102 175Q122 171 130 173L110 188Z",
						stripe,
						0,
					);
					oval(128, 171, 10 + 2 * pose.smile, 5 + pose.smile, "#ee795d73");
				});
			path("M102 166Q156 248 259 170L249 220H108Z", "#a548353a", 0);
		});
		path(head, "", 2.4);
		for (const r of [false, true])
			mirror(r, () => {
				c.save();
				c.translate(132, 112);
				c.rotate(rad * (r ? -3 : 9) * pose.twitch);
				c.translate(-132, -112);
				path(
					"M112 134Q106 103 115 78Q118 70 126 75Q144 82 157 97",
					"#ffb361",
					2.6,
				);
				path(
					"M118 124Q112 96 121 79Q135 87 143 104L133 101L139 108L129 108L133 113Q125 112 118 124",
					grad(119, 82, 134, 120, "#de7360", "#ffab91"),
					1.3,
				);
				path("M118 124Q110 99 121 80Q117 97 125 115Z", "#ffbc99", 0);
				c.restore();
				path("M107 142L128 145L127 151L105 148Z", teal, 2);
				c.save();
				c.translate(0, -pose.brow + (r ? 1 : -1) * pose.look * 0.33);
				path("M143 119Q150 112 158 117", "", 2.7);
				c.restore();
				const closed = pose.blink;
				const top = (15.5 + pose.brow * 0.22 - 2.4 * pose.smile) * (1 - closed);
				const y = 149 + 2 * closed - 0.8 * pose.smile;
				const lift = closed * (5.5 + 3 * pose.smile);
				const upper =
					"M134 " +
					y +
					"C134 " +
					(y - top * 1.33 - lift) +
					" 165 " +
					(y - top * 1.33 - lift) +
					" 165 " +
					y;
				const eye =
					upper +
					"C165 " +
					(y + top * (1.33 - 0.23 * pose.smile) - lift) +
					" 134 " +
					(y + top * (1.33 - 0.23 * pose.smile) - lift) +
					" 134 " +
					y +
					"Z";
				path(eye, "#fffaf2", 1.5);
				clip(eye, () => {
					const px = 150.5 + (r ? -1 : 1) * pose.look,
						py = 149 + pose.down - 1.9 * pose.smile;
					oval(
						px,
						py,
						9.5,
						12.5,
						grad(px, py - 9, px, py + 11, "#24233a", "#383857", "#955a35"),
					);
					oval(px, py - 1, 7.6, 10, ink);
					oval(px + (r ? 3 : -3), py - 6, 3.15, 3.4, "white");
					oval(px + (r ? -3 : 3), py + 5, 1.35, 1.5, "#fffbe0");
				});
				path(upper, "", 1.65 + 1.3 * closed);
				path("M158 176Q132 168 100 175M154 179Q130 178 108 193", "", 0.98);
			});
		path("M168 147Q181 140 194 147L194 153Q181 146 168 153Z", teal, 2);
		for (const x of [149, 213]) {
			oval(x, 150.8, 23, 23, "#ffffff06", 7.5);
			c.strokeStyle = teal;
			c.lineWidth = 4;
			c.stroke();
			path("M" + (x - 16) + " 145q3 -8 11 -11", "", 3, "#ffffffb5");
		}
		const s = pose.speech?.opening ?? pose.smile;
		const cheeks = "M159 177C160 188 175 189 181 179C187 189 202 188 203 177";
		const lip =
			"M163 183Q175 188 181 179Q187 188 199 183 C194 " +
			(185 + 21 * s) +
			" 168 " +
			(185 + 21 * s) +
			" 163 183Z";
		c.save();
		if (pose.speech) {
			c.translate(181, 0);
			c.scale(0.84 + 0.16 * pose.speech.spread, 1);
			c.translate(-181, 0);
		}
		c.globalAlpha = Math.min(1, s * 4);
		path(lip, "#773748", 1.6);
		clip(lip, () => oval(181, 190 + 9 * s, 11, 8, "#f38478"));
		c.restore();
		path(cheeks, "", 2.1);
		path("M181 173V179M158 178L161 176M201 176L204 178", "", 1.9);
		path(
			"M173 166Q181 162 189 166Q187 172 181 173Q175 172 173 166Z",
			"#ec8a78",
			1.9,
		);
		oval(179, 166.5, 2.9, 1.1, "#ffd3b7");
		path("M175 " + (192 + 10 * s) + "q6 3 12 0", "", 1.3, "#a56243");
	}
	oval(181, 396, 94, 7, "#d4ad814a");
	oval(143, 395, 31, 5, "#94644735");
	oval(220, 395, 31, 5, "#94644735");
	const joints = skeleton(c, rig, pose, (part) => {
		switch (part) {
			case 8:
				tail();
				break;
			case 6:
			case 7:
				mirror(part === 7, () => {
					const dx =
						(part === 7 ? -1 : 1) *
						(rig.points[part][0] - muop.points[part][0] + pose.angles[0] * 0.9);
					const dy = rig.points[part][1] - muop.points[part][1] + pose.shift;
					// Join at the rotated torso edge while keeping each foot on the floor.
					const [hipX, hipY] = rotate(
						[part === 7 ? 245 : 117, 347 + pose.shift],
						rig.points[0],
						pose.angles[0],
					);
					path(
						"M" +
							(part === 7 ? 362 - hipX : hipX) +
							" " +
							hipY +
							"Q" +
							(118 + dx * 0.45) +
							" " +
							(353 + dy * 0.4) +
							" 130 377C112 380 117 396 137 396Q166 396 166 384Q" +
							(165 + dx) +
							" " +
							(365 + dy * 0.3) +
							" 177 345L162 323Z",
						orange,
					);
					path(
						"M129 379Q130 385 153 379L165 381Q169 393 140 395Q113 395 122 384Z",
						tan,
						0,
					);
					path(
						"M129 377Q137 375 142 378M130 384Q124 389 129 394M142 384Q135 389 139 395",
						"",
						1.6,
					);
					path("M125 360L144 366L128 368Z", stripe, 0);
				});
				break;
			case 0:
				path(
					"M128 200C109 223 90 295 117 347Q181 376 245 347C270 288 254 232 231 200Z",
					grad(181, 231, 181, 366, "#de8138", "#ffa951", "#ffb05e", orange),
					0,
				);
				path(
					"M128 200C109 223 90 295 117 347M154 359Q181 365 208 359M245 347C270 288 254 232 231 200",
				);
				oval(
					181,
					287,
					54,
					61,
					grad(180, 230, 180, 350, "#f2ad62", "#ffda9d", "#ffd69c"),
				);
				path(
					"M111 300L130 306L110 310ZM246 279L228 292L252 287ZM249 307L233 319L251 314Z",
					stripe,
					0,
				);
				c.save();
				c.translate(119, 222);
				c.rotate(pose.scarf * rad);
				c.translate(-119, -222);
				path(
					"M114 205Q91 224 60 216Q54 228 66 240Q62 261 93 254L128 229",
					gold,
				);
				path("M68 242Q95 240 114 215Q94 248 68 250Z", "#e7ac39", 0);
				c.restore();
				break;
			case 2:
			case 4:
				arm(part);
				break;
			case 9:
				band("M219 225Q190 269 117 315", 14, "#a8522840");
				path("M218 218Q196 268 117 311L122 320Q198 275 228 222Z", mint, 2.2);
				path(
					"M93 300Q95 286 111 289L137 300L131 339Q128 358 94 345Q80 341 93 300Z",
					mint,
				);
				path("M129 302L123 344L117 347Q119 308 129 302Z", "#539983", 0);
				path(
					"M130 299Q122 304 118 318Q112 332 91 322Q85 316 94 295Q100 284 113 291Z",
					mint,
					2,
				);
				oval(101, 316, 3, 4, "#5ca898", 1.6);
				break;
			case 10:
				path(
					"M199 228Q206 266 200 304L214 302L224 306L240 301Q242 259 221 224Z",
					gold,
				);
				path("M204 248L216 269L210 245Z", "#cf8b29", 0);
				path(
					"M116 210Q155 268 244 220L242 230Q170 283 117 229Z",
					"#a0523040",
					0,
				);
				path(
					"M117 192Q104 216 118 224Q180 276 244 224Q255 214 243 191Z",
					grad(185, 208, 185, 254, "#efaf33", "#ffe578", "#e8ad35"),
				);
				path("M125 215Q176 245 232 218Q180 253 125 215", "#e9ab32", 0);
				break;
			case 1:
				face();
				break;
		}
	});
	c.restore();
	if (active >= 0) {
		c.save();
		c.setTransform(1, 0, 0, 1, 0, 0);
		c.strokeStyle = "#36489199";
		c.lineWidth = 2 * scale;
		c.beginPath();
		for (const [i, j] of [
			[0, 1],
			[1, 2],
			[2, 3],
			[1, 4],
			[4, 5],
			[0, 6],
			[0, 7],
			[0, 8],
		]) {
			c.moveTo(...joints[i]);
			c.lineTo(...joints[j]);
		}
		c.stroke();
		joints.forEach(([x, y], i) => {
			oval(x, y, 5 * scale, 5 * scale, i === active ? "#ff5565" : "#99f9e2", 2);
		});
		c.restore();
	}
	return joints;
}
