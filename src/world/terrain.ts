import * as T from 'three';
import type { Island } from '../types/world';
import { appearance, randomSource } from './landscapes';
import { buildLandmark } from './landmarks';
import { Sculpture, type Point } from './sculpt';

const TAU = Math.PI * 2;

export function createIsland(island: Island) {
	const design = appearance(island);
	const { style, snow, autumn, desert, blossom } = design;
	const rand = randomSource(design.seed);
	const pick = <A>(list: A[]) => list[Math.floor(rand() * list.length)];
	const b = new Sculpture();
	const group = new T.Group();
	const grass = snow
		? 0xe0f5ff
		: desert
			? 0xffdc95
			: autumn
				? 0xe4a441
				: style === 'grove'
					? 0x93bf58
					: pick([0x82bb48, 0x89cb51, 0xa0c54c, 0x6bc673]);
	const leaves = blossom
		? [0xf2749d, 0xff99ae, 0xffc1cc]
		: autumn
			? [0xeb5335, 0xff852b, 0xffba34]
			: [0x178451, 0x43ac54, 0x79c345];
	const rocks =
		style === 'summit' || snow
			? [0x435375, 0x57668c, 0x8b95ab]
			: [0x514566, 0x6c5268, 0x8c6168, 0x956f70];
	const edge = snow ? 0xb8e3fc : desert ? 0xf0ad58 : autumn ? 0xc7762a : 0x56993e;
	const side = 22;
	const radii = Array.from({ length: side }, () => 2.94 + rand() * 0.55);
	const skew = rand() * 0.74 - 0.37;
	function ring(scale: number, y: number, jitter: number, offset = 0): Point[] {
		return radii.map((r, i) => {
			const a = (i * TAU) / side + offset;
			return [
				Math.sin(a) * r * scale + skew * (1 - scale),
				y + (rand() - 0.5) * jitter,
				Math.cos(a) * r * scale * 0.94,
			];
		});
	}
	const top = ring(1, 0, 0);
	const rings = [
		top,
		ring(1.015, -0.25, 0.19),
		ring(0.97, -0.48, 0.18),
		ring(0.81, -1.26, 0.73, 0.06),
		ring(0.53, -2.12, 0.9, -0.1),
		ring(0.19, -2.76, 0.37, 0.1),
		ring(0.01, -3.05, 0.1),
	];
	for (let i = 0; i < side; i++) {
		const j = (i + 1) % side;
		b.triangle([0, 0, 0], top[i], top[j], grass);
		rings.slice(1).forEach((lower, k) => {
			const upper = rings[k];
			const color = k === 0 ? edge : k === 1 ? (desert ? 0xcd8345 : 0xb37958) : pick(rocks);
			b.triangle(upper[i], lower[i], upper[j], color);
			b.triangle(upper[j], lower[i], lower[j], color);
		});
		const [x, , z] = top[i];
		if (i === 1 || i === 2) continue;
		if (rand() > 0.26) {
			b.stone(
				pick(rocks),
				x * 0.85,
				-0.93,
				z * 0.85,
				0.36 + rand() * 0.33,
				0.53 + rand() * 0.54,
				0.48,
				rand()
			);
			b.stone(edge, x * 0.97, -0.23, z * 0.97, 0.45, 0.21 + rand() * 0.31, 0.4);
		}
		if (!desert && !snow && rand() > 0.45) {
			const length = 2 + Math.floor(rand() * 6);
			for (let k = 0; k < length; k++) {
				b.stone(
					k % 2 ? leaves[0] : edge,
					x * 1.018 + rand() * 0.11,
					-0.31 - k * 0.18,
					z * 1.02,
					0.135,
					0.2,
					0.13
				);
			}
		}
	}
	for (let i = 0; i < 9; i++) {
		const a = rand() * TAU,
			r = 1.6 + rand() * 2.7,
			size = 0.07 + rand() * 0.19;
		b.stone(
			pick(rocks),
			Math.sin(a) * r,
			-1.4 - rand() * 1.97,
			Math.cos(a) * r,
			size,
			size * 1.53,
			size,
			a
		);
	}

	// An inlet and a split waterfall, narrowing to mist beneath the island.
	const water = [0x1db9d3, 0x37d7ea, 0x87f1f3];
	const fall =
		['summit', 'grove', 'coast'].includes(style) || /water|river|lake/i.test(island.inspiration ?? '');
	if (fall) {
		b.stone(0x26c6d7, 1.19, 0.008, 1.86, 0.76, 0.04, 0.68);
		for (let i = 0; i < 6; i++) {
			const x = 0.8 + i * 0.127;
			const color = pick(water);
			const z = 3.18 - (x - 0.81) * 0.5;
			b.box(color, x, 0.029, (z + 1.92) / 2, 0.136, 0.045, z - 1.92);
			b.box(0xeaffff, x, 0.034, z, 0.139, 0.092, 0.19);
			const end: Point = [x - 0.06, -1.81 - rand() * 0.51, z + 0.31];
			b.pole(color, [x, 0.025, z], [x, -0.61, z + 0.23], 0.115, 0.104, 5);
			b.pole(color, [x, -0.61, z + 0.23], end, 0.104, 0.015, 5);
			b.stone(0xb8fbff, x, -2.41 - rand() * 0.46, z + 0.33, 0.043, 0.09, 0.046);
		}
		for (let i = 0; i < 9; i++)
			b.stone(0xecffff, 0.75 + rand() * 0.77, 0.064, 2.08 + rand() * 0.45, 0.072, 0.042, 0.087);
	}

	function tree(x: number, z: number, s: number) {
		b.stone(edge, x, 0.01, z, s * 0.65, 0.026, s * 0.62);
		b.pillar(0x76412e, x, 0.47 * s, z, 0.12 * s, 0.07 * s, 0.97 * s, 6);
		if (style === 'summit' || snow || (!blossom && rand() > 0.52)) {
			for (let k = 0; k < 3; k++) {
				b.pillar(
					snow && k > 0 ? 0xf0ffff : [0x186455, 0x248460, 0x51a956][k],
					x,
					(0.72 + 0.36 * k) * s,
					z,
					(0.52 - k * 0.083) * s,
					0,
					0.99 * s,
					7
				);
			}
		} else {
			for (let i = 0; i < 4; i++) {
				const a = (i * TAU) / 3;
				b.stone(
					leaves[i === 3 ? 2 : i % 2],
					x + (i === 3 ? 0 : Math.cos(a) * s * 0.32),
					(i === 3 ? 1.52 : 1.15) * s,
					z + (i === 3 ? 0 : Math.sin(a) * s * 0.26),
					s * 0.53,
					s * 0.55,
					s * 0.54,
					a
				);
			}
		}
	}
	if (!fall && style !== 'city' && style !== 'space') {
		for (let i = 0; i < 25; i++) {
			const x = 1.43 + (rand() - 0.5) * 1.24,
				z = 1.39 + rand() * 0.93,
				h = 0.14 + rand() * 0.25;
			if (Math.hypot(x, z) > 2.75) continue;
			b.pillar(0x408341, x, h / 2, z, 0.027, 0.021, h, 4);
			b.stone(pick([0xffd259, 0xf75558, 0xfff0fe]), x, h, z, 0.096, 0.126, 0.098);
		}
	}
	if (style !== 'coast') {
		for (let i = 0; i < 13; i++) {
			const a = 1.18 + i * 0.33;
			const r = 2.38 + rand() * 0.27;
			if (i % 3 === 1 && rand() < 0.6) continue;
			const height = (0.48 + rand() * 0.52) * (i === 0 || i === 12 ? 0.79 : 1);
			tree(Math.sin(a) * r, Math.cos(a) * r * 0.94, height);
		}
	}
	for (let i = 0; i < 52; i++) {
		const a = rand() * TAU,
			r = 2.12 + rand() * 0.78,
			x = Math.sin(a) * r,
			z = Math.cos(a) * r * 0.94;
		if (z > 1.39 && x > -0.6 && x < 1.82) continue;
		const s = 0.096 + rand() * 0.25;
		const rock = i % 4 === 0 || desert;
		b.stone(
			rock ? (snow ? 0xbfd9e1 : 0xffdfb1) : pick(leaves),
			x,
			0.061,
			z,
			s,
			s * (rock ? 0.7 : 1.13),
			s * 0.85,
			a
		);
		if (!rock && !snow && i % 2 === 0)
			b.stone(pick([0xfff9dc, 0xff6887, 0xffce22]), x, 0.07 + s, z, 0.08);
	}
	for (let i = 0; i < 6; i++) {
		b.stone(
			desert ? 0xc68b50 : 0xffdc98,
			-0.28 + 0.17 * Math.sin(i),
			0.012,
			1.01 + i * 0.305,
			0.27,
			0.032,
			0.14,
			0.16 * Math.cos(i)
		);
	}
	const rotor = buildLandmark(b, design, rand);
	group.rotation.y = -0.32 + rand() * 0.19;
	const mesh = b.mesh();
	group.add(mesh);
	if (rotor) group.add(rotor);
	return { group, rotor };
}
