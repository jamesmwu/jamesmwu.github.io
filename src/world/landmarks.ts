import { Sculpture, type Point } from './sculpt';
import type { appearance } from './landscapes';

type Design = ReturnType<typeof appearance>;
const cream = 0xffefd2,
	wood = 0x813c2c,
	ink = 0x273451,
	gold = 0xffbc45,
	red = 0xd83c37;

function cottage(b: Sculpture, x: number, z: number, s: number, roof: number) {
	b.box(wood, x, 0.1 * s, z, 1.85 * s, 0.2 * s, 1.4 * s);
	b.box(cream, x, 0.64 * s, z, 1.64 * s, 1.08 * s, 1.26 * s);
	for (const side of [-1, 1]) {
		b.box(roof, x + side * 0.49 * s, 1.51 * s, z, 1.32 * s, 0.15 * s, 1.62 * s, [0, 0, -side * 0.68]);
		b.box(wood, x + side * 0.77 * s, 0.65 * s, z + 0.64 * s, 0.09 * s, 1.12 * s, 0.08 * s);
		b.box(wood, x + side * 0.45 * s, 0.71 * s, z + 0.64 * s, 0.36 * s, 0.44 * s, 0.07 * s);
		b.box(gold, x + side * 0.45 * s, 0.71 * s, z + 0.68 * s, 0.27 * s, 0.32 * s, 0.03 * s);
		b.box(wood, x + side * 0.45 * s, 0.71 * s, z + 0.7 * s, 0.035 * s, 0.32 * s, 0.025 * s);
		b.box(wood, x + side * 0.83 * s, 0.65 * s, z, 0.04 * s, 0.45 * s, 0.54 * s);
		b.box(gold, x + side * 0.84 * s, 0.65 * s, z, 0.04 * s, 0.35 * s, 0.42 * s);
		b.triangle(
			[x - 0.9 * s, 1.15 * s, z + side * 0.63 * s],
			[x + 0.9 * s, 1.15 * s, z + side * 0.63 * s],
			[x, 1.91 * s, z + side * 0.63 * s],
			cream
		);
	}
	b.box(wood, x, 0.47 * s, z + 0.66 * s, 0.35 * s, 0.75 * s, 0.09 * s);
	b.box(wood, x, 1.36 * s, z + 0.66 * s, 0.21 * s, 0.21 * s, 0.05 * s, [0, 0, 0.785]);
	b.box(0xb65540, x + 0.56 * s, 1.66 * s, z - 0.26 * s, 0.26 * s, 0.98 * s, 0.27 * s);
	b.box(cream, x + 0.56 * s, 2.14 * s, z - 0.26 * s, 0.33 * s, 0.13 * s, 0.34 * s);
	b.box(wood, x, 1.94 * s, z, 0.14 * s, 0.12 * s, 1.68 * s);
}

function palm(b: Sculpture, x: number, z: number, s: number) {
	b.pole(0x9a5030, [x, 0, z], [x - 0.24 * s, 1.5 * s, z], 0.125 * s, 0.076 * s);
	for (let i = 0; i < 9; i++) {
		const a = i * 2.4;
		const tip: Point = [
			x + (0.48 * Math.sin(a) - 0.24) * s,
			(1.8 - (i % 3) * 0.1) * s,
			z + 0.48 * Math.cos(a) * s,
		];
		const color = [0x0f986f, 0x83c946, 0x42b75e][i % 3];
		b.pole(color, [x - 0.24 * s, 1.5 * s, z], tip, 0.075 * s, 0.16 * s, 4);
		b.pole(
			color,
			tip,
			[x + (0.9 * Math.sin(a) - 0.24) * s, (1.52 - (i % 3) * 0.16) * s, z + 0.9 * Math.cos(a) * s],
			0.16 * s,
			0.005,
			4
		);
	}
}

function tower(b: Sculpture, x: number, z: number, h: number, roof: number) {
	b.pillar(0xffdfb0, x, h * 0.5, z, 0.45, 0.4, h);
	b.pillar(wood, x, h, z, 0.49, 0.52, 0.18);
	b.pillar(roof, x, h + 0.53, z, 0.63, 0.025, 1.08);
	b.box(ink, x, h - 0.46, z + 0.4, 0.13, 0.36, 0.075);
	b.pillar(gold, x, h + 1.07, z, 0.072, 0.072, 0.15);
}

// Landmarks share a ground plane with the generated landscape. Return a separate
// rotor for a mill so that only its blades need to move each frame.
export function buildLandmark(b: Sculpture, design: Design, rand: () => number) {
	const { style, accent } = design;
	switch (style) {
		case 'cottage':
			cottage(b, -0.38, -0.25, 1.18, accent);
			for (const side of [-1, 1]) {
				for (let i = 0; i < 5; i++) b.box(cream, side * (0.8 + 0.32 * i), 0.24, 1.01, 0.105, 0.49, 0.09);
				b.box(cream, side * 1.44, 0.3, 1.02, 1.48, 0.11, 0.07);
			}
			break;
		case 'coast':
			for (let i = 0; i < 5; i++)
				b.pillar(
					i % 2 ? red : cream,
					-0.64,
					0.245 + i * 0.49,
					-0.45,
					0.61 - i * 0.05,
					0.56 - i * 0.05,
					0.49,
					12
				);
			b.pillar(ink, -0.64, 2.48, -0.45, 0.58, 0.58, 0.14, 12);
			b.pillar(gold, -0.64, 2.8, -0.45, 0.36, 0.36, 0.54);
			for (let i = 0; i < 6; i++)
				b.pillar(
					ink,
					-0.64 + 0.36 * Math.sin((i * Math.PI) / 3),
					2.8,
					-0.45 + 0.36 * Math.cos((i * Math.PI) / 3),
					0.03,
					0.03,
					0.54
				);
			b.pillar(red, -0.64, 3.21, -0.45, 0.56, 0.03, 0.42);
			b.box(wood, -0.64, 0.37, 0.12, 0.35, 0.72, 0.1);
			for (const y of [1.19, 2.1]) b.stone(ink, -0.64, y, 0.11 - y * 0.078, 0.108, 0.14, 0.06);
			cottage(b, 0.58, -0.66, 0.6, 0x3187ae);
			palm(b, 1.88, 0.45, 0.94);
			palm(b, -1.98, 0.4, 0.69);
			palm(b, 1.82, -1.1, 0.72);
			break;
		case 'summit':
			for (const [x, z, h] of [
				[-1, -0.9, 2.26],
				[0.25, -1.28, 3.35],
				[1.33, -0.88, 1.84],
			]) {
				b.pillar(0x687e9c, x, h * 0.49, z, h * 0.48, 0.02, h, 7);
				b.pillar(0xfffaff, x, h * 0.816, z, h * 0.188, 0.005, h * 0.37, 7);
				b.stone(0x8b9ca3, x, 0.28, z + 0.52, 0.78, 0.75, 0.65);
			}
			cottage(b, -0.68, 0.76, 0.64, red);
			b.pillar(wood, 0.25, 3.58, -1.28, 0.03, 0.03, 0.75);
			b.box(red, 0.51, 3.81, -1.28, 0.54, 0.28, 0.045);
			break;
		case 'grove':
			for (let i = 0; i < 3; i++) {
				const y = 0.5 + i * 0.91;
				const r = 1.07 - i * 0.19;
				b.box(cream, 0, y, -0.66, r * 1.52, 0.99, r * 1.52);
				for (const s of [-1, 1]) {
					b.box(red, s * r * 0.66, y, -0.66, r * 0.12, 0.99, r * 1.6);
					b.box(wood, s * r * 0.3, y, 0.76 * r - 0.65, r * 0.27, 0.56, 0.06);
				}
				b.pillar(0x28405b, 0, y + 0.56, -0.66, r * 1.87, r * 0.68, 0.57, 4, [0, Math.PI / 4, 0]);
				b.pillar(red, 0, y + 0.28, -0.66, r * 1.88, r * 1.88, 0.09, 4, [0, Math.PI / 4, 0]);
			}
			b.pillar(gold, 0, 3.35, -0.66, 0.13, 0, 0.79);
			for (const side of [-1, 1]) b.pillar(red, side * 0.62, 0.78, 1.27, 0.09, 0.075, 1.59);
			b.box(red, 0, 1.25, 1.27, 1.82, 0.11, 0.14);
			b.box(ink, 0, 1.62, 1.27, 2.12, 0.15, 0.23);
			break;
		case 'music': {
			b.box(ink, 0, 1.1, -0.56, 3.07, 2.19, 1.13);
			b.box(wood, 0, 1.86, -0.54, 3.14, 0.15, 1.17);
			b.box(ink, 0, 2.26, -0.56, 3.24, 0.13, 1.23);
			b.box(gold, 0, 2.19, -0.56, 3.18, 0.045, 1.18);
			b.box(ink, 0, 0.86, 0.38, 3.13, 0.19, 1.07);
			for (let i = 0; i < 14; i++) {
				b.box(cream, i * 0.21 - 1.37, 1, 0.46, 0.2, 0.12, 0.82);
				if (![2, 6].includes(i % 7)) b.box(ink, i * 0.21 - 1.265, 1.11, 0.25, 0.122, 0.13, 0.48);
			}
			for (const side of [-1, 1]) {
				b.box(ink, side * 1.46, 0.41, 0.68, 0.15, 0.82, 0.15);
				b.box(cream, side * 0.29, 1.57, 0.17, 0.55, 0.76, 0.08, [-0.22, 0, 0]);
				for (let j = 0; j < 5; j++)
					b.box(wood, side * 0.29, 1.72 - j * 0.086, 0.19 + j * 0.02, 0.38, 0.014, 0.025);
				const x = side * 0.78,
					y = side * 0.2 + 2.65;
				b.stone(gold, x, y, -0.37, 0.24, 0.155, 0.16);
				b.box(gold, x + 0.18, y + 0.36, -0.37, 0.078, 0.74, 0.08);
				b.box(gold, x + 0.33, y + 0.68, -0.37, 0.37, 0.12, 0.08, [0, 0, -0.25]);
			}
			break;
		}
		case 'books': {
			for (let i = 0; i < 4; i++) {
				const c = [0x427cb5, 0xe27438, 0x1f9386, accent][i];
				const y = 0.21 + i * 0.45,
					z = -0.3;
				const a = i % 2 === 0 ? 0.1 : -0.1;
				b.box(cream, 0, y, z, 2.55, 0.37, 1.69, [0, a, 0]);
				for (const side of [-1, 1]) b.box(c, 0, y + 0.19 * side, z, 2.69, 0.067, 1.8, [0, a, 0]);
				b.box(c, -1.29, y, z + 1.29 * a, 0.13, 0.42, 1.8, [0, a, 0]);
			}
			for (const side of [-1, 1]) {
				b.box(wood, 0.68 * side, 2, -0.37, 1.47, 0.11, 1.76, [0, 0, side * 0.36]);
				b.box(cream, 0.65 * side, 2.15, -0.37, 1.37, 0.24, 1.66, [0, 0, side * 0.36]);
				for (let i = 0; i < 6; i++)
					b.box(0xb38462, 0.61 * side, 2.28, -0.94 + i * 0.2, 0.73, 0.012, 0.046, [0, 0, side * 0.36]);
			}
			b.box(red, 0.45, 1.56, 0.65, 0.21, 0.8, 0.06, [0.06, 0, 0]);
			break;
		}
		case 'city':
			for (const [x, z, base] of [
				[-0.71, -0.69, 2.5],
				[0.47, -0.84, 3.35],
				[1.55, -0.49, 1.45],
				[-1.44, 0.37, 1.3],
				[0.24, 0.35, 1.06],
			]) {
				const h = base + rand() * 0.62;
				const glass = rand() > 0.5 ? 0x256699 : 0x388594;
				b.box(glass, x, h / 2, z, 0.84, h, 0.81);
				b.box(cream, x, h, z, 0.94, 0.16, 0.92);
				b.box(ink, x, h + 0.14, z, 0.55, 0.19, 0.46);
				for (let y = 0.34; y < h - 0.1; y += 0.35) {
					b.box(0x9ee6ea, x, y, z, 0.86, 0.075, 0.83);
					for (const side of [-1, 1]) {
						b.box(
							rand() > 0.52 ? gold : 0x69bdde,
							x + side * 0.19,
							y - 0.15,
							z + 0.41,
							0.26,
							0.16,
							0.025
						);
						b.box(cream, x + side * 0.395, h / 2, z + 0.405, 0.07, h, 0.07);
					}
				}
				if (h > 3) b.pillar(accent, x, h + 0.52, z, 0.05, 0.018, 0.85);
			}
			break;
		case 'dome':
			b.pillar(cream, -0.18, 0.67, -0.52, 1.33, 1.2, 1.34, 16);
			b.pillar(ink, -0.18, 1.38, -0.52, 1.39, 1.39, 0.19, 16);
			b.stone(0x345e9d, -0.18, 1.44, -0.52, 1.32, 1.32, 1.32);
			b.pole(ink, [0, 1.8, -0.33], [1.47, 3.07, 0.61], 0.25, 0.34);
			b.pole(gold, [1.29, 2.91, 0.49], [1.49, 3.09, 0.62], 0.385, 0.385);
			b.pole(0x64ccea, [1.49, 3.09, 0.62], [1.51, 3.11, 0.63], 0.31, 0.31);
			for (let i = 0; i < 12; i++) {
				const a = (i * Math.PI) / 6;
				b.box(
					i === 0 ? wood : gold,
					-0.18 + 1.28 * Math.sin(a),
					0.64,
					-0.52 + 1.28 * Math.cos(a),
					0.22,
					i === 0 ? 1.25 : 0.45,
					0.07,
					[0, a, 0]
				);
			}
			break;
		case 'space':
			b.pillar(ink, 0, 0.12, -0.46, 1.38, 1.27, 0.24, 12);
			b.pillar(cream, 0, 1.88, -0.46, 0.56, 0.5, 2.76, 12);
			b.pillar(accent, 0, 3.66, -0.46, 0.5, 0.02, 0.81, 12);
			b.pillar(ink, 0, 0.55, -0.46, 0.6, 0.41, 0.55);
			b.stone(ink, 0, 2.55, 0.04, 0.31, 0.31, 0.085);
			b.stone(0x5ceeff, 0, 2.55, 0.105, 0.22, 0.22, 0.06);
			for (const side of [-1, 1]) {
				b.pillar(accent, side * 0.65, 1.04, -0.46, 0.31, 0.16, 1.69);
				b.pillar(cream, side * 0.65, 2.04, -0.46, 0.16, 0, 0.32);
			}
			break;
		case 'keep':
			b.box(0xfee4c6, 0, 0.92, -0.52, 2.48, 1.85, 1.93);
			b.box(wood, 0, 0.63, 0.47, 0.74, 1.25, 0.08);
			for (const s of [-1, 1]) {
				tower(b, 1.14 * s, 0.44, 1.68, accent);
				tower(b, 0.81 * s, -1.18, 2.42, accent);
			}
			tower(b, 0, -0.34, 3.18, accent);
			break;
		case 'studio': {
			b.pillar(cream, -0.28, 1.09, -0.53, 0.88, 0.58, 2.18, 12);
			b.pillar(accent, -0.28, 2.47, -0.53, 0.91, 0.08, 0.85, 12);
			b.box(wood, -0.28, 0.47, 0.29, 0.4, 0.91, 0.1);
			b.pole(wood, [-0.28, 1.94, -0.55], [-0.28, 1.94, 0.63], 0.12);
			const sails = new Sculpture();
			for (let i = 0; i < 4; i++) {
				const a = (i * Math.PI) / 2;
				sails.box(wood, Math.cos(a) * 0.85, Math.sin(a) * 0.85, 0, 1.71, 0.085, 0.08, [0, 0, a]);
				sails.box(
					cream,
					Math.cos(a) * 1.14 - Math.sin(a) * 0.17,
					Math.sin(a) * 1.14 + Math.cos(a) * 0.17,
					0,
					1.09,
					0.3,
					0.06,
					[0, 0, a]
				);
			}
			sails.stone(gold, 0, 0, 0.11, 0.19);
			const rotor = sails.mesh();
			rotor.position.set(-0.28, 1.94, 0.59);
			return rotor;
		}
	}
}
