import type { WorldConnection, WorldIsland, WorldNode } from '../types/world';

export interface Point {
	x: number;
	y: number;
}

export function projectPositions(nodes: WorldNode[]) {
	// Keep hand-placed landmarks when they fit. Fill gaps before shrinking a crowded island.
	if (nodes.length <= 4 && nodes.every((n) => !n.offset)) {
		return [
			[],
			[{ x: 0, y: 0 }],
			[
				{ x: -1.22, y: 0.65 },
				{ x: 1.25, y: -0.85 },
			],
			[
				{ x: -1.35, y: 0.4 },
				{ x: 1.3, y: -1.1 },
				{ x: 0.4, y: 1.55 },
			],
			[
				{ x: -1.45, y: 0.9 },
				{ x: 1.4, y: -0.98 },
				{ x: -0.56, y: -1.24 },
				{ x: 0.6, y: 1.13 },
			],
		][nodes.length];
	}
	const points: Point[] = [];
	const candidates = Array.from({ length: 89 }, (_, i) => {
		const angle = i * 2.4;
		const radius = 2.16 * Math.sqrt(i / 88);
		return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
	});
	for (const node of nodes) {
		const offset = node.offset;
		if (
			offset &&
			Math.hypot(offset.x, offset.z) < 2.6 &&
			points.every((p) => Math.hypot(p.x - offset.x, p.y - offset.z) > 1)
		) {
			points.push({ x: offset.x, y: offset.z });
		} else {
			function score(p: Point) {
				return Math.min(
					3 - Math.hypot(p.x, p.y) * 0.6,
					...points.map((other) => Math.hypot(p.x - other.x, p.y - other.y))
				);
			}
			points.push(candidates.reduce((best, p) => (score(p) > score(best) ? p : best)));
		}
	}
	return points;
}

export function mapLayout(
	islands: WorldIsland[],
	links: WorldConnection[],
	width: number,
	height: number
) {
	const count = islands.length;
	const cols = Math.min(count, Math.max(1, Math.round(Math.sqrt((count * width) / height))));
	const rows = Math.ceil(count / cols);
	const w = Math.max(width, cols * 160);
	const h = Math.max(height, rows * 113);
	const dx = w / cols;
	const dy = h / rows;
	const size = Math.min(dx * 0.84, (dy - 22) * 1.02, count === 1 ? 510 : 352);
	const slots = islands.map((_, i) => {
		const row = Math.floor(i / cols);
		const rowCount = Math.min(cols, count - row * cols);
		return {
			x: w / 2 + ((i % cols) - (rowCount - 1) / 2) * dx,
			y: (row + 0.5) * dy - 9,
		};
	});
	const order = new Map(islands.map((island, i) => [island.id, i]));
	// Prefer neighboring slots for connected islands so short routes don't cross.
	function cost() {
		let sum = 0;
		for (const link of links) {
			const a = slots[order.get(link.fromIslandId) ?? -1];
			const b = slots[order.get(link.toIslandId) ?? -1];
			if (a && b) sum += ((a.x - b.x) / dx) ** 2 + ((a.y - b.y) / dy) ** 2;
		}
		return sum;
	}
	let best = cost();
	if (count <= 32) {
		for (let i = count - 2; i >= 0; i--) {
			for (let j = i + 1; j < count; j++) {
				const a = slots[i];
				slots[i] = slots[j];
				slots[j] = a;
				const score = cost();
				if (score < best - 0.01) best = score;
				else {
					slots[j] = slots[i];
					slots[i] = a;
				}
			}
		}
	}
	return { w, h, size, slots };
}

export function landmarkLabels(points: Point[], size: number, active: number[]) {
	// Balance both sides. When space runs out, always keep the selected label.
	const perSide = Math.max(1, Math.floor((size * 0.78) / 39));
	const labels = points
		.map((p, i) => ({ ...p, i, left: p.x < 0.5, top: p.y }))
		.sort((a, b) => Number(active.includes(b.i)) - Number(active.includes(a.i)))
		.slice(0, perSide * 2)
		.sort((a, b) => a.x - b.x);
	const split = Math.ceil(labels.length / 2);
	labels.forEach((p, i) => {
		p.left = i < split;
	});
	for (const side of [labels.slice(0, split), labels.slice(split)]) {
		side.sort((a, b) => a.y - b.y);
		const gap = 39 / size;
		side.forEach((p, i) => {
			const offset = (i - (side.length - 1) / 2) * 0.12;
			p.top = Math.min(
				0.86 - (side.length - i - 1) * gap,
				Math.max(p.y - 0.05 + offset, i ? side[i - 1].top + gap : 0.08)
			);
		});
	}
	return labels;
}

export function routeLayout(slots: Point[], size: number, width: number, height: number) {
	const occupied: Point[] = [];
	return (start: Point, end: Point) => {
		const vertical = start.x === end.x;
		const loop = start === end;
		const midX = (start.x + end.x) / 2;
		const midY = (start.y + end.y) / 2;
		const origin = {
			x: midX + (vertical ? (midX < width / 2 ? 1 : -1) * size * (loop ? 0.32 : 0.22) : 0),
			y: midY + (loop ? -size * 0.27 : vertical ? 6 : start.y === end.y ? -size * 0.12 : 4),
		};
		// Move buttons off other buttons and unrelated islands in dense maps.
		function fits(p: Point) {
			return (
				p.x > 18 &&
				p.x < width - 18 &&
				p.y > 18 &&
				p.y < height - 18 &&
				occupied.every((q) => Math.hypot(q.x - p.x, q.y - p.y) >= 40) &&
				slots.every(
					(q) =>
						q === start || q === end || Math.hypot((p.x - q.x) / 0.45, (p.y - q.y) / 0.38) > size + 30
				)
			);
		}
		let badge = origin;
		for (let i = 1; i <= 12 && !fits(badge); i++) {
			const shift = Math.ceil(i / 2) * 43 * (i % 2 ? 1 : -1);
			badge = { x: origin.x + (vertical ? shift : 0), y: origin.y + (vertical ? 0 : shift) };
		}
		if (!fits(badge)) badge = origin;
		occupied.push(badge);
		const { x, y } = badge;
		const path = loop
			? `M${start.x},${start.y} Q${start.x},${y} ${x},${y} Q${x},${start.y} ${start.x},${start.y}`
			: `M${start.x},${start.y} Q${2 * x - midX},${2 * y - midY} ${end.x},${end.y}`;
		return { x, y, path };
	};
}
