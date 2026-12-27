import { useEffect, useState } from 'react';

export function ConfettiBurst({ active }: { active: boolean }) {
	const [bits, setBits] = useState<number[]>([]);

	useEffect(() => {
		if (!active) {
			setBits([]);
			return;
		}
		setBits(Array.from({ length: 18 }, (_, i) => i));
	}, [active]);

	if (bits.length === 0) return null;

	return (
		<div className="confetti-burst" aria-hidden="true">
			{bits.map((bit) => (
				<span key={bit} style={{ ['--i' as string]: bit }} />
			))}
		</div>
	);
}
