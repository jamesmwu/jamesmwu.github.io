import { useEffect, useRef } from 'react';

import type { WorldData } from '@/types/world';
import { WorldScene, type SceneHit } from '@/world/WorldScene';

interface LabelState {
	priorityCounts: Record<string, number>;
	unreadIslands: Record<string, boolean>;
	islandTitles: Record<string, string>;
	nodeTitles: Record<string, string>;
	connectionLabels: Record<string, string>;
}

interface WorldCanvasProps {
	data: WorldData;
	focusedIslandId: string | null;
	onHover: (hit: SceneHit | null) => void;
	onSelect: (hit: SceneHit | null) => void;
	labelState: LabelState;
}

export function WorldCanvas({
	data,
	focusedIslandId,
	onHover,
	onSelect,
	labelState,
}: WorldCanvasProps) {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const overlayRef = useRef<HTMLDivElement>(null);
	const sceneRef = useRef<WorldScene | null>(null);
	const labelsRef = useRef(labelState);
	labelsRef.current = labelState;

	useEffect(() => {
		const canvas = canvasRef.current;
		const overlay = overlayRef.current;
		if (!canvas || !overlay) return;

		const scene = new WorldScene(canvas);
		sceneRef.current = scene;
		scene.onHover = onHover;
		scene.onSelect = onSelect;
		scene.setData(data);
		scene.setFocus(focusedIslandId);

		let frame = 0;
		const renderLabels = () => {
			frame = requestAnimationFrame(renderLabels);
			const width = overlay.clientWidth;
			const height = overlay.clientHeight;
			const projected = scene.projectLabels(width, height);
			const state = labelsRef.current;
			overlay.replaceChildren();
			projected.forEach((label) => {
				if (!label.visible) return;
				const el = document.createElement('div');
				el.className = `world-pill world-pill-${label.kind}`;
				el.style.transform = `translate(-50%, -100%) translate(${label.x}px, ${label.y}px)`;
				if (label.kind === 'island') {
					const title = document.createElement('span');
					title.textContent = state.islandTitles[label.id] ?? label.id;
					el.appendChild(title);
					const count = state.priorityCounts[label.id] ?? 0;
					if (count > 0) {
						const badge = document.createElement('b');
						badge.textContent = String(count);
						el.appendChild(badge);
					}
					if (state.unreadIslands[label.id]) {
						el.appendChild(document.createElement('i'));
					}
				} else if (label.kind === 'node') {
					el.textContent = state.nodeTitles[label.id] ?? label.id;
				} else {
					el.textContent = state.connectionLabels[label.id] ?? 'Connection';
				}
				overlay.appendChild(el);
			});
		};
		renderLabels();

		const onResize = () => scene.resize();
		window.addEventListener('resize', onResize);

		return () => {
			cancelAnimationFrame(frame);
			window.removeEventListener('resize', onResize);
			scene.dispose();
			sceneRef.current = null;
		};
		// Scene is created once; data and focus updates happen in later effects.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	useEffect(() => {
		sceneRef.current?.setData(data);
	}, [data]);

	useEffect(() => {
		sceneRef.current?.setFocus(focusedIslandId);
	}, [focusedIslandId]);

	useEffect(() => {
		if (!sceneRef.current) return;
		sceneRef.current.onHover = onHover;
		sceneRef.current.onSelect = onSelect;
	}, [onHover, onSelect]);

	return (
		<div className="world-canvas-wrap">
			<canvas ref={canvasRef} className="world-canvas" />
			<div ref={overlayRef} className="world-label-layer" />
		</div>
	);
}
