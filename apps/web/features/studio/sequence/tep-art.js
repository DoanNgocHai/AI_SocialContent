// Studio rig v2. Geometry adapted from reference/curious-character/{tep.js,dew/dew.js}.
// A normalized action clock controls poses; elapsed seconds drive idle motion.
export function createArtist(c) {
	let clock = 0,
		mouth = 0,
		lipSpread = 0,
		emphasis = 0;
	const ink = "#12334a",
		mint = "#67e2b5",
		shade = "#27b69e",
		orange = "#ff6647",
		gold = "#ffcb46",
		ivory = "#fff8db",
		pi = Math.PI;
	const { sin, cos } = Math,
		cl = (x) => Math.max(0, Math.min(1, x)),
		sm = (x) => cl(x) ** 2 * (3 - 2 * cl(x)),
		lerp = (x, y, f) => x + (y - x) * f;
	function at(x, y, r, s, fn) {
		c.save();
		c.translate(x, y);
		c.rotate(r);
		c.scale(s, s);
		fn();
		c.restore();
	}
	function paint(f, b, w) {
		if (f) {
			c.fillStyle = f;
			c.fill();
		}
		if (b) {
			c.strokeStyle = b;
			c.lineWidth = w;
			c.stroke();
		}
	}
	function o(x, y, r, f, b, w = 3, h = r) {
		c.beginPath();
		c.ellipse(x, y, r, h, 0, 0, 2 * pi);
		paint(f, b, w);
	}
	function path(d, f, b, w = 3) {
		const p = new Path2D(d);
		if (f) {
			c.fillStyle = f;
			c.fill(p);
		}
		if (b) {
			c.lineWidth = w;
			c.strokeStyle = b;
			c.stroke(p);
		}
	}
	function line(x, y, u, v, b, w = 2) {
		c.beginPath();
		c.moveTo(x, y);
		c.lineTo(u, v);
		paint(null, b, w);
	}
	function box(x, y, w, h, r, f, b, l = 2) {
		c.beginPath();
		c.roundRect(x, y, w, h, r);
		paint(f, b, l);
	}
	function text(label, x, y, size, color = ink) {
		c.font = "900 " + size + 'px "Segoe UI",sans-serif';
		c.textAlign = "center";
		c.fillStyle = color;
		c.fillText(label, x, y);
	}
	function grad(a, b) {
		const g = c.createLinearGradient(0, 0, 0, 640);
		g.addColorStop(0, a);
		g.addColorStop(1, b);
		c.fillStyle = g;
		c.fillRect(-1, -1, 362, 642);
	}
	function star(x, y, s, col) {
		at(x, y, 0, s, () =>
			path("M0 -10 Q1 -1 9 0 Q1 1 0 10 Q-1 1 -9 0 Q-1 -1 0 -10", col),
		);
	}
	function cloud(x, y, s) {
		at(x, y, 0, s, () => {
			for (const [a, b, r] of [
				[-52, 0, 18],
				[-25, -10, 29],
				[3, -19, 38],
				[41, -4, 23],
			])
				o(a, b, r, "#fffce8");
			box(-80, 0, 164, 20, 10, "#fffce8");
		});
	}
	function sky(t) {
		grad("#2786ce", "#ffefb4");
		const sun = c.createRadialGradient(26, 105, 20, 34, 134, 232);
		sun.addColorStop(0, "#fff6b7bb");
		sun.addColorStop(1, "#fff6b700");
		c.fillStyle = sun;
		c.fillRect(0, 0, 360, 380);
		c.save();
		c.translate(6 * sin(t * 0.34), 0);
		cloud(296 - 3 * t, 142, 0.53);
		cloud(96 + 1.2 * t, 224, 0.58);
		cloud(395 - t * 2, 308, 1);
		o(30, 52, 82, "#ffe986", null, 0);
		for (let i = 0; i < 12; i++)
			at(30, 52, (i * pi) / 6 + 0.05 * t, 1, () =>
				line(92, 0, 107, 0, "#fff7ac", 5),
			);
		for (let i = 0; i < 7; i++) {
			const x = i * 76 - 30,
				y = 390 + 18 * sin(i * 7);
			box(x, y, 74, 135, 5, "#80ccde");
			for (let j = 0; j < 3; j++)
				box(x + 10 + 20 * j, y + 14, 12, 26, 3, "#acf3ed");
		}
		for (let i = 0; i < 15; i++) {
			const x = i * 31 - 32;
			o(x, 441 + 15 * sin(i), 38, i % 2 ? "#178d95" : "#23b499");
		}
		c.restore();
		for (let j = 0; j < 3; j++) {
			const x = 260 + j * 21 + 9 * sin(t * 0.71 + j),
				y = 188 + 4 * sin(t * 2.3 + j) - j * 8;
			at(x, y, 0, 0.65, () =>
				path("M-9 -4 Q-3 -5 0 0 Q3 -5 9 -4", null, "#3374a899", 2),
			);
		}
		path("M-5 -5H235L186 113L-10 171Z", "#943c41", ink, 3);
		for (let i = 0; i < 6; i++)
			at(i * 40 - 20, 104 - i * 9, -0.22, 1, () => {
				box(-22, -146, 45, 180, 17, i % 2 ? "#ff7054" : "#ffdb97", ink, 2);
				line(-17, 8, 19, 8, "#ffffff65", 3);
			});
		for (let i = 0; i < 6; i++)
			at(i * 40 - 20, 104 - i * 9, -0.22, 1, () => {
				line(-17, 21, 16, 21, "#81303845", 2);
				line(-14, -96, -14, 8, "#fff3ac55", 3);
			});
		box(-15, 455, 400, 200, 0, "#ffce83", ink, 3);
		for (let i = 0; i < 7; i++)
			line(0, 471 + i * 28, 360, 471 + i * 28, "#e5a261", 2);
	}
	function arm(x, y, u, v) {
		line(x, y, u, v, ink, 20);
		line(x, y, u, v, mint, 14);
		o(u, v, 10, mint, ink, 2);
		for (let i = -1; i <= 1; i++) {
			const a = Math.atan2(v - y, u - x) + i * 0.83;
			line(
				u + 4 * cos(a),
				v + 4 * sin(a),
				u + 12 * cos(a),
				v + 12 * sin(a),
				mint,
				5,
			);
		}
	}
	function mascot(t, pose, look, tilt, talk, prop, gesture) {
		// Feet anchored while the chest rises. Tail, scarf and head have separate pivots.
		const breath = 2 * sin(3.3 * clock) - 3 * emphasis;
		talk = mouth;
		const skin = c.createLinearGradient(-28, -32, 15, 45);
		skin.addColorStop(0, "#a2ffcd");
		skin.addColorStop(0.55, "#54dbac");
		skin.addColorStop(1, "#169b90");
		at(-38, 52, sin(clock * 3) * 0.08, 1, () => {
			const tail =
				"M9 0 C-70 29 -109 -33 -69 -53 C-38 -68 -24 -25 -53 -21 Q-63 -21 -64 -31";
			path(tail, null, ink, 25);
			path(tail, null, shade, 19);
			path("M-14 3 C-53 7 -86 -12 -79 -34", null, mint, 6);
		});
		for (const i of [-1, 1]) {
			line(i * 22, 46, i * 27, 74, ink, 22);
			line(i * 22, 46, i * 27, 74, shade, 15);
			o(i * 30 + 4, 77, 22, mint, ink, 3, 10);
		}
		at(0, breath, 0, 1, () => {
			box(-57, -16, 58, 72, 18, "#c37637", ink, 3);
			box(-57, -13, 38, 27, 8, gold, ink, 3);
			o(-43, 11, 4, ink);
			o(0, 15, 44, skin, ink, 3, 53);
			o(6, 24, 29, "#fff4bd", null, 0, 34);
			line(-27, -15, 30, 48, ink, 11);
			line(-27, -15, 30, 48, "#bf623a", 6);
			o(14, 31, 10, gold, ink, 2);
			star(14, 31, 0.65, ink);
			at(-28, -23, 0.1 * sin(6 * clock), 1, () =>
				path(
					"M0 0 Q-25 -23 -67 -11 L-57 0 L-69 11 Q-37 3 -7 16Z",
					orange,
					ink,
					3,
				),
			);
			box(-45, -34, 91, 25, 12, orange, ink, 3);
			path("M-11 -19 L22 6 L34 -21", orange, ink, 3);
			if (gesture?.left) arm(-36, 4, ...gesture.left);
			else arm(-36, 4, -50 + pose * 9, 34 - pose * 19);
			at(
				1 + emphasis * 2,
				-51 + emphasis * 5,
				tilt + emphasis * 0.095,
				1,
				() => {
					path(
						"M-58 -24 Q-48 -79 4 -73 Q56 -73 65 -24 Q83 23 19 29 Q-68 41 -58 -24Z",
						skin,
						ink,
						3,
					);
					for (let i = 0; i < 3; i++)
						o(-50 + i * 9, -7 + (i % 2) * 7, 3.5, shade);
					path("M-53 -34 Q-33 -71 7 -68", null, "#edffd487", 4);
					const blink = Math.max(
						0.045,
						1 - 1.15 * Math.max(0, cos(clock * 2.8 + 2)) ** 100,
					);
					for (const i of [-1, 1]) {
						const x = i * 28 + 8;
						o(x + 1, -17, 29, "#13413739");
						o(x, -21, 28, gold, ink, 3);
						path("M" + (x - 23) + " -29 q5 -14 21 -16", null, "#fff4bf", 2.5);
						o(x, -21, 22, "#fffeef", ink, 2);
						at(x, -21, 0, 1, () => {
							if (blink < 0.23) {
								path("M-13 1 Q0 -7 13 1", null, ink, 3);
								return;
							}
							c.scale(1, blink);
							o(6 * look, -5, 13, ink);
							o(6 * look + 4, -10, 4, "white");
							o(6 * look - 5, -1, 2, "#8bdcf7");
						});
						const brow =
							-55 - (i > 0 ? 4 : 0) - 5 * emphasis - 4 * cl(-tilt * i * 6);
						line(x - 9, brow, x + 7, brow - 2 + i * 3 * tilt, ink, 3.5);
					}
					line(7, -22, 9, -22, ink, 6);
					o(-20, 10, 8, "#ff9280", null, 0, 4);
					o(50, 7, 7, "#ff9280", null, 0, 4);
					if (talk > 0.055) {
						const width = 10 + 4.6 * lipSpread,
							height = 1.6 + 7.7 * talk;
						at(17, 13 + talk, -0.06, 1, () => {
							c.beginPath();
							c.ellipse(0, 0, width, height, 0, 0, 2 * pi);
							c.fillStyle = ink;
							c.fill();
							c.clip();
							o(
								0,
								height * 0.93,
								width * 0.78,
								"#ff8974",
								null,
								0,
								height * 0.57,
							);
							if (lipSpread > 0.12)
								o(
									0,
									-height,
									width * 0.88,
									ivory,
									null,
									0,
									height * 0.42 * lipSpread,
								);
						});
					} else path("M5 11 Q17 23 31 9", null, ink, 3);
				},
			);
			let x = 53 + 18 * pose,
				y = 29 - 52 * pose;
			if (gesture?.right) [x, y] = gesture.right;
			if (prop) at(x, y, 0.27 - 0.13 * pose, 1, prop);
			arm(34, 5, x, y);
			if (gesture?.point) {
				line(x + 6, y, x + 23, y - 5, ink, 9);
				line(x + 5, y, x + 23, y - 5, mint, 5);
			}
		});
	}
	function glass() {
		line(0, 7, 0, -58, ink, 14);
		line(0, 7, 0, -58, orange, 8);
		o(0, -89, 42, "#befaffb8", ink, 9);
		o(0, -89, 42, null, gold, 4);
		path("M-28 -95 Q-25 -114 -7 -119", null, "white", 5);
	}

	// 360 x 640 stage. The actor, jars and droplets keep their own transforms.
	const navy = "#10334c",
		paper = "#fff9e6",
		aqua = "#63d9f5",
		blue = "#2281b9",
		melon = "#ff754d";
	const ease = (t, a, b) => sm((t - a) / (b - a));
	function tag(s, x, y, size = 15, bg = navy, fg = paper) {
		c.font = "900 " + size + 'px "Segoe UI",sans-serif';
		const w = c.measureText(s).width + size * 1.6;
		box(x - w / 2, y - size * 1.05, w, size * 1.75, size * 0.75, bg);
		text(s, x, y + size * 0.18, size, fg);
	}
	function spark(x, y, t, size = 1) {
		const k = cl(t / 0.14) * (1 - ease(t, 0.2, 0.58));
		if (!k) return;
		at(x, y, 0.3 * t, k * size, () => {
			star(0, 0, 1.45, gold);
			star(13, -10, 0.62, paper);
		});
	}
	function lab(t) {
		sky(clock);
		const wood = c.createLinearGradient(0, 377, 0, 640);
		wood.addColorStop(0, "#ffe7af");
		wood.addColorStop(0.4, "#edaf73");
		wood.addColorStop(1, "#b96449");
		box(-2, 376, 364, 270, 0, wood, ink, 3);
		for (let j = 0; j < 20; j++) {
			const x = ((43 * j) % 383) - 32,
				y = 390 + ((j * 19) % 232);
			at(x, y, 0, 1, () =>
				path("M0 0 Q24 -4 54 0 T95 0", null, "#a356352c", 1.4),
			);
		}
		for (let j = 0; j < 4; j++)
			path("M" + (j * 109 - 20) + " 378 l-83 262 h32 l77 -262Z", "#ffedbf2a");
		for (let j = 0; j < 6; j++)
			line(0, 400 + j * 48, 360, 400 + j * 48, "#cb804c", 1.6);
		path("M0 378 H360 V390 L0 435Z", "#ffe2a1");
		for (let j = 0; j < 4; j++)
			o(35 + 80 * j, 421 + (j % 2) * 35, 18, "#bc6a3f33", null, 0, 2);
	}
	function drop(x, y, r) {
		if (r < 0.05) return;
		at(x, y, 0, r, () => {
			path(
				"M0 -1.36 C.14 -.69 1.2 .02 .78 .71 C.56 1.14 -.44 1.3 -.79 .67 C-1.14 .04 -.16 -.66 0 -1.36Z",
				"#43bce9",
				ink,
				0.13,
			);
			o(-0.22, 0.13, 0.21, "white", null, 0, 0.31);
			o(0.12, 0.65, 0.14, "#b1f7ff", null, 0, 0.09);
		});
	}
	function iceGlass(x, y, z, t, beads) {
		at(x, y, 0, z, () => {
			o(0, 0, 56, "#70422e30", null, 0, 10);
			const rim = "M-49 -138 L-36 -4 Q0 9 36 -4 L49 -138Z";
			path(rim, "#def9ffcf", ink, 3);
			c.save();
			c.clip(new Path2D(rim));
			const water = c.createLinearGradient(-40, -100, 35, -20);
			water.addColorStop(0, "#c2fdff");
			water.addColorStop(0.55, "#61caee");
			water.addColorStop(1, "#339aca");
			box(-55, -98, 110, 100, 0, water);
			for (let b = 0; b < 9; b++)
				o(
					-29 + ((b * 9) % 59),
					-9 - ((b * 19 + clock * 11) % 71),
					1.2,
					"#ffffffaa",
				);
			o(0, -98, 47, "#caf6ff", "#5195b3", 1.3, 6);
			for (const [a, b, r] of [
				[-15, -82, 0.23],
				[18, -83, -0.22],
				[-22, -108, -0.24],
				[8, -113, 0.42],
				[28, -101, 0.46],
			]) {
				at(a, b + sin(t * 2 + a) * 1.25, r, 1, () => {
					box(-15, -14, 30, 28, 6, "#e6fcffed", "#4b9abd", 1.4);
					path("M-12 9L10 -10V10Z", "#aedfff");
					line(-10, -7, -2, -9, "white", 3);
				});
			}
			line(-37, -137, -26, -12, "#ffffffdd", 5);
			line(39, -125, 31, -40, "#ffffff99", 2);
			c.restore();
			o(0, -138, 49, "#d7f3ff79", ink, 2.6, 8);
			o(0, -138, 44, null, "white", 1.6, 5);
			if (beads) {
				for (let i = 0; i < 13; i++)
					drop(-32 + ((i * 23) % 64), -34 - ((i * 47) % 91), 1.8 + (i % 3));
				drop(7, -65 + 19 * ease(t, 0.65, 2), 7);
			}
		});
	}
	function actor(t, x, y, z, pose, look, tilt, talk) {
		at(x, y, 0, z, () => mascot(t, pose, look, tilt, talk, null));
	}
	function jar(x, y, k, cold, wet, t) {
		at(x, y, 0, k, () => {
			o(0, 0, 60, "#62382139", null, 0, 11);
			const color = cold ? "#c6efffa6" : "#fffde785";
			path(
				"M-41 -138H41V-121Q55 -116 55 -97V-15Q55 0 40 0H-40Q-55 0 -55 -15V-97Q-55 -116 -41 -121Z",
				color,
				ink,
				3,
			);
			o(0, -10, 48, null, "#528da6", 1.5, 6);
			line(-44, -98, -44, -30, "#ffffffc9", 6);
			line(44, -68, 44, -20, "#ffffffb5", 3);
			box(-49, -150, 98, 23, 7, cold ? "#3999cc" : "#ffe089", ink, 3);
			for (let i = -4; i < 5; i++)
				line(i * 10, -145, i * 10, -133, "#17395455", 2);
			o(0, -149, 47, cold ? "#95e4ff" : "#ffe9b7", ink, 2, 5);
			if (wet > 0)
				for (let i = 0; i < 25; i++) {
					const u = cl(wet * 1.7 - ((i * 17) % 23) / 30);
					drop(
						-39 + (i % 5) * 19 + 4 * sin(i),
						-104 +
							Math.floor(i / 5) * 17 +
							4 * sin(i * 23) +
							u * u * (i % 4) * 2,
						(3 + (i % 4) * 0.87) * u,
					);
				}
		});
	}

	function paintScene(i, t, u, talk) {
		if (i === 1) {
			lab(t);
			actor(t, 31, 352, 1.45, 0.58, 1, 0.15, talk);
			iceGlass(246, 473, 2.06, t, false);
			for (let j = 0; j < 10; j++)
				drop(202 + ((j * 19) % 105), 248 + ((j * 31) % 157), 2 + (j % 4));
			const dy = 319 + 70 * ease(t, 0.6, 2.2);
			drop(247, dy, 17);
			spark(258, dy - 14, t - 1.32);
			tag("Mặt ngoài", 235, 125, 19);
			path("M297 143Q355 189 308 " + (dy - 29) + " L271 " + dy, null, melon, 4);
			at(273, dy, -0.5, 1, () => path("M-6 0L8 -7V7Z", melon));
		} else if (i <= 4) {
			lab(t);
			const show = i === 2 ? ease(t, 0, 0.4) : 1;
			const wet = i === 4 ? 1 : i === 3 ? ease(t, 1.5, 3) : 0;
			const up = i === 3 ? sin(pi * ease(t, 0.1, 1.35)) * 42 : 0;
			box(-2, 350, 364, 55, 0, "#de965a", ink, 2);
			box(-2, 344, 364, 16, 0, "#ffcf87", ink, 2);
			o(172, 344, 69, "#70422e30", null, 0, 6);
			actor(
				t,
				187,
				264,
				0.92,
				0.42 + 0.35 * sin(t * 4),
				sin(t * 3),
				sin(t * 2) * 0.12,
				talk,
			);
			jar(
				91,
				438 + 180 * (1 - (i === 2 ? ease(t, 0.66, 1.15) : 1)),
				1,
				false,
				0,
				t,
			);
			jar(
				269,
				438 - up + 180 * (1 - (i === 2 ? ease(t, 1.04, 1.49) : 1)),
				1,
				true,
				wet,
				t,
			);
			if (i === 2) tag("Hai lọ khô, đậy kín", 180, 113, 19);
			if (i === 3) {
				tag("Làm lạnh một lọ", 180, 112, 19);
				for (let q = 0; q < 8; q++) {
					const a = (q * pi) / 4 + t * 0.22;
					at(
						269 + 74 * cos(a),
						356 - up + 88 * sin(a),
						a,
						cl(sin(pi * u)),
						() => {
							for (let k = 0; k < 3; k++)
								at(0, 0, (k * pi) / 3, 1, () => line(-7, 0, 7, 0, "#fff", 2.2));
						},
					);
				}
			}
			if (i === 4) {
				tag("Nước từ đâu ra?", 180, 109, 21);
				spark(317, 297, t - 0.16);
				spark(234, 365, t - 0.5);
				spark(301, 390, t - 0.9);
			}
			if (i >= 3) {
				tag("Lọ thường", 91, 395, 14);
				tag("Lọ lạnh", 269, 395, 14, blue);
			}
		} else if (i < 8) {
			grad("#0e2a46", "#126e85");
			for (let j = 0; j < 40; j++)
				o((j * 71) % 360, 123 + j * 11, 1, "#c7fff92c");
			const dt = [0, 3.92, 6.84][i - 5] + t;
			const wall = 348 - 89 * ease(dt, 2.55, 4.8);
			const cool = ease(dt, 4.65, 6.5),
				dew = ease(dt, 6.95, 9.1);
			if (i === 5) {
				tag("Hơi nước", 180, 115, 22, paper, navy);
				at(98, 446, 0, 0.79, () => mascot(t, 0.88, 1, -0.2, talk, glass));
			} else
				tag(
					i === 6 ? "Không khí lạnh đi" : "Ngưng tụ",
					180,
					115,
					21,
					paper,
					navy,
				);
			c.save();
			c.beginPath();
			c.rect(0, 146, 360, 345);
			c.clip();
			const glow = c.createLinearGradient(wall - 170, 0, wall, 0);
			glow.addColorStop(0, "#38ccfe00");
			glow.addColorStop(1, "#68e6ff78");
			c.globalAlpha = cool;
			c.fillStyle = glow;
			c.fillRect(wall - 170, 146, 170, 345);
			c.globalAlpha = 1;
			for (let j = 0; j < 58; j++) {
				let base = ((j * 47) % 212) + 18,
					y = 180 + ((j * 73) % 269);
				let x = base + 16 * sin(dt * (1 + (j % 4)) * 0.85 + j);
				y += 14 * cos(dt * (1 + (j % 3)) + j);
				if (i === 5 && x < 150 && y > 340) continue;
				const sink = j % 3 === 0 ? 0 : ease(dew, 0, 0.6 + 0.1 * (j % 4));
				x = lerp(x, wall - 10, sink);
				y = lerp(y, 215 + 48 * (j % 5), sink);
				const k = (1 - sink) * (1.7 + (j % 3) * 0.73);
				if (k > 0.08) {
					o(x, y, k, "#a6eef8");
					o(x - 1, y - 1, k * 0.48, "#fff");
				}
			}
			if (dt > 2.55) {
				const opening = ease(dt, 2.55, 3.92);
				c.globalAlpha = opening;
				box(wall, 152, 155, 334, 17, "#aeebff", paper, 3);
				for (let j = 0; j < 4; j++)
					at(wall + 63, 195 + j * 85, -0.3 + j * 0.25, 1, () => {
						box(-35, -33, 70, 69, 12, "#ddf8ff", blue, 2);
						path("M-30 27L27 -28V26Z", "#8ed6eb");
					});
				line(wall + 11, 171, wall + 11, 468, "white", 5);
				c.globalAlpha = 1;
				for (let j = 0; j < 5; j++) {
					const r = (13 + (j % 3) * 3) * ease(dew, 0.12 + j * 0.08, 0.98);
					if (r > 0.01)
						at(
							wall - r * 1.14,
							215 + j * 48 + (j === 3 ? 13 * ease(t, 2, 2.8) : 0),
							1.57,
							1,
							() => drop(0, 0, r),
						);
				}
			}
			c.restore();
			if (i === 6 || i === 7) {
				tag("Không khí", 77, 403, 13, navy);
				tag("Thành cốc", 287, 403, 13, blue);
			}
		} else {
			lab(t);
			const end = i === 9;
			const place = end ? ease(t, 0.57, 1.64) : 0;
			const lift = end ? 38 * (ease(t, 0.14, 0.57) - ease(t, 1.55, 1.97)) : 0;
			const x = 135 + (end ? 13 * ease(t, 0.2, 1.11) : 0);
			o(x - 12, 442, 91, "#70422e30", null, 0, 10);
			actor(
				t,
				x,
				351,
				1.02,
				end ? 0.05 + 0.91 * ease(t, 1.6, 2.17) : 0.6,
				1 - 0.9 * ease(t, 1.54, 2.45),
				-0.12 + 0.1 * sin(t * 4),
				talk,
			);
			if (end) {
				const px = 420 - 145 * place;
				o(px, 442, 63, "#864137", ink, 2, 14);
				o(px, 436, 63, melon, ink, 2, 14);
				o(px, 436, 52, null, gold, 2, 10);
			} else {
				for (let q = 0; q < 3; q++) drop(227 + q * 49, 441 + 5 * sin(q), 4);
			}
			iceGlass(275, 438 - lift - 5 * place, 0.99, t, true);
			if (end) {
				tag(
					t < 1.42 ? "Thêm đế lót" : "Bàn khô rồi!",
					180,
					126,
					21,
					navy,
					gold,
				);
				spark(227, 315, t - 2.12);
				spark(92, 225, t - 2.33);
			} else {
				tag("Nước từ không khí", 180, 124, 19);
				for (let q = 0; q < 6; q++) {
					const k = (t * 0.66 + q * 0.166) % 1;
					o(
						344 - 39 * k,
						317 + q * 17 - 29 * sin(pi * k),
						2.7 * sm(k),
						"#fff",
						blue,
						1,
					);
				}
			}
		}
	}
	function paintGesture(id, t, u) {
		lab(t);
		if (id >= 14) {
			const lift = sm(u * 5) * (1 - sm((u - 0.78) * 5));
			const swing = sin(u * 4 * pi),
				pop = Math.max(0, 1 - ((u - 0.32) / 0.15) ** 2);
			const x = id === 17 ? 169 : 193;
			const jump = id === 15 ? 42 * pop : 0;
			const gesture =
				id === 14
					? { right: [53 - 31 * lift, 29 - 49 * lift + 3 * swing] }
					: id === 15
						? {
								left: [-50 - 20 * lift, 34 - 63 * lift],
								right: [53 + 18 * lift, 29 - 64 * lift],
							}
						: id === 16
							? {
									left: [-50 - 25 * lift, 34 - 35 * lift - 15 * swing],
									right: [53 + 22 * lift, 29 - 30 * lift + 15 * swing],
								}
							: {
									right: [53 + 29 * lift, 29 - 44 * lift + 4 * swing],
									point: lift > 0.6,
								};
			o(x - 17, 444, 96 - jump * 0.6, "#70422e38", null, 0, 10);
			at(x, 344 - jump, 0, 1.16, () =>
				mascot(
					t,
					0,
					id === 16 ? -swing : id === 15 ? 0 : lift,
					id === 14 ? -0.21 * lift : id === 16 ? 0.13 * swing : 0.09 * lift,
					id === 15 ? lift : 0,
					null,
					gesture,
				),
			);
			if (id === 14)
				for (let j = 0; j < 3; j++)
					o(
						245 + j * 22,
						184 - j * 20 + 4 * swing,
						1 + (4 + j * 4) * sm(u * 6 - j),
						ivory,
						ink,
						2,
					);
			if (id === 15)
				for (let j = -1; j <= 1; j++)
					star(
						x + 77 * j,
						120 + 35 * Math.abs(j),
						lift * (1.5 + 0.5 * swing),
						gold,
					);
			if (id === 16) {
				o(105, 294 - 15 * swing, 17 * lift, gold, ink);
				at(281, 294 + 15 * swing, 0.2 * swing, lift, () =>
					box(-15, -15, 30, 30, 4, orange, ink, 3),
				);
			}
			if (id === 17)
				star(314, 316 + 4 * swing, lift * (1.5 + 0.5 * swing), gold);
		} else {
			const cup = id === 0,
				asking = cup || id === 10,
				search = id === 11,
				celebrate = id === 13;
			const pose = asking
				? 0.46 + 0.42 * sm(u * 4) - 0.22 * sm((u - 0.72) * 4)
				: search
					? 0.56 + sin(3 * t) * 0.17
					: 0.48 + 0.45 * sin(4 * t);
			const jump = celebrate
				? Math.max(0, 1 - ((t - 0.83) / 0.33) ** 2) * 56
				: 0;
			const x = cup ? 135 : 201;
			const scale = cup ? 1.03 : 1.19;
			o(x - 17, 444, 98 - jump * 0.6, "#70422e38", null, 0, 10);
			at(x, 444 - 86 * scale - jump, 0, scale, () =>
				mascot(
					t,
					pose,
					cup ? 1 - 0.7 * ease(u, 0.67, 0.92) : search ? 1 : cos(2 * t),
					asking ? -0.14 * cos(t * 3) : 0.08 * sin(3 * t),
					mouth,
					search ? glass : null,
				),
			);
			if (asking)
				at(x + 39, 152 + sin(4 * t) * 6, 0.16 * sin(t * 3), 1, () =>
					text("?", 0, 0, 61, ink),
				);
			if (cup) iceGlass(274, 443, 1.06, t, true);
			if (celebrate)
				for (let j = 0; j < 8; j++)
					spark(91 + j * 28, 149 + 50 * sin(j * 4), t - 0.51 - j * 0.13);
		}
	}
	const lengths = [
		2.64, 2.56, 4.29, 3.11, 3, 3.92, 2.92, 2.98, 2.99, 3.44, 4.5, 4.5, 4.5, 4.5,
		4.5, 4, 5, 4,
	];
	return (id, progress, seconds, opening, spread = 0, nod = 0) => {
		clock = seconds;
		mouth = opening;
		lipSpread = spread;
		emphasis = nod;
		const u = cl(progress),
			t = u * lengths[id];
		c.setTransform(2, 0, 0, 2, 0, 0);
		c.lineCap = c.lineJoin = "round";
		c.save();
		// Push toward the subject without exposing the edges of the set.
		const z = 1 + 0.044 * sm(u),
			x = id === 1 || id === 4 ? 252 : 180;
		c.translate(x * (1 - z), 320 * (1 - z));
		c.scale(z, z);
		if (id >= 1 && id <= 9) paintScene(id, t, u, mouth);
		else paintGesture(id, t, u);
		c.restore();
	};
}
