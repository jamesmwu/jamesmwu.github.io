import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Maximize, Minus, Plus } from 'lucide-react';
import type { Island } from '@/types/world';
import { createWorldScene } from './WorldScene';

export function WorldCanvas({
	islands,
	focus,
	preview,
	onFocus,
}: {
	islands: Island[];
	focus: { id: string | null };
	preview: boolean;
	onFocus: (id: string | null) => void;
}) {
	const canvas = useRef<HTMLCanvasElement>(null);
	const engine = useRef<ReturnType<typeof createWorldScene>>(null);
	const handler = useRef(onFocus);
	const [flat, setFlat] = useState(false);
	const [touched, interact] = useState(false);
	const labels = useRef<HTMLDivElement>(null);
	useLayoutEffect(() => {
		handler.current = onFocus;
	});
	useEffect(() => {
		const scene = createWorldScene(canvas.current!, (id) => handler.current(id));
		engine.current = scene;
		setFlat(!scene);
		return () => {
			scene?.dispose();
			engine.current = null;
		};
	}, []);
	useEffect(() => {
		const scene = engine.current;
		if (!scene) return;
		scene.populate(islands);
		scene.labels.clear();
		labels.current?.querySelectorAll('button').forEach((el, i) => scene.labels.set(islands[i].id, el));
	}, [islands, preview]);
	useEffect(() => {
		engine.current?.focus(preview ? null : focus.id);
	}, [focus, preview]);
	return (
		<div className="archipelago">
			<canvas
				ref={canvas}
				aria-label="Island world"
				onPointerDown={() => interact(true)}
				onWheel={() => interact(true)}
			/>
			<div ref={labels} className={flat ? 'island-labels flat' : 'island-labels'}>
				{!preview &&
					islands.map((island) => (
						<button
							key={island.id}
							aria-pressed={focus.id === island.id}
							onClick={() => onFocus(island.id)}
						>
							{island.title}
						</button>
					))}
			</div>
			{!flat && (
				<div className="camera">
					{!touched && !preview && <span>Drag to orbit · Scroll to zoom</span>}
					<div>
						<button aria-label="Zoom out" title="Zoom out" onClick={() => engine.current?.zoom(1.24)}>
							<Minus />
						</button>
						<button aria-label="View all islands" title="View all islands" onClick={() => onFocus(null)}>
							<Maximize />
						</button>
						<button aria-label="Zoom in" title="Zoom in" onClick={() => engine.current?.zoom(0.8)}>
							<Plus />
						</button>
					</div>
				</div>
			)}
		</div>
	);
}
