export function arrange(count: number, aspect: number) {
	// Stagger the back rows vertically as well as in depth. The initial camera
	// can then see each island without flattening the scene into a screen grid.
	const cols = Math.min(count, Math.max(1, Math.round(Math.sqrt(count * aspect * 0.84))));
	const rows = Math.ceil(count / cols);
	const positions = Array.from({ length: count }, (_, i) => {
		const row = Math.floor(i / cols);
		const across = Math.min(cols, count - row * cols);
		const k = (rows - 1) / 2 - row;
		return { x: ((i % cols) - (across - 1) / 2) * 10.55, y: k * 4.32, z: -k * 8.08 };
	});
	const span = Math.max((cols * 10.55 - 0.45) / aspect, rows * 9.2 + 1.75);
	return { positions, distance: span * 1.46 + Math.max(0, rows - 1) * 1.88 };
}
