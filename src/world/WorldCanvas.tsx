import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link2, Mountain, RotateCcw, RotateCw } from 'lucide-react';

import type { WorldData, WorldIsland, WorldNode, WorldTarget } from '@/types/world';
import { createScene } from './WorldScene';
import { landmarkLabels, mapLayout, routeLayout, type Point } from './layout';
import { ends, keyOf, resolve, type Place } from './worldModel';

interface Props {
	data: WorldData;
	target?: WorldTarget;
	hover?: WorldTarget;
	highlight: (place?: WorldTarget) => void;
	open: (place: WorldTarget) => void;
}

function Island({
	island,
	nodes,
	selected,
	pair,
	size,
	open,
}: {
	island: WorldIsland;
	nodes: WorldNode[];
	selected?: string;
	pair?: (string | undefined)[];
	size: number;
	open?: Props['open'];
}) {
	const canvas = useRef<HTMLCanvasElement>(null);
	const [points, setPoints] = useState<Point[]>([]);
	const [failed, setFailed] = useState(false);
	const [angle, turn] = useState(0);
	const drag = useRef<{ x: number; start: number; moved: boolean } | null>(null);
	const scene = useMemo(() => createScene(island, nodes, selected), [island, nodes, selected]);
	useLayoutEffect(() => () => scene.dispose(), [scene]);
	useLayoutEffect(() => {
		if (!canvas.current) return;
		try {
			const projected = scene.draw(canvas.current, angle);
			if (!projected) setFailed(true);
			else if (open) setPoints(projected);
		} catch {
			setFailed(true);
		}
	}, [scene, angle, size, open]);

	const labels = landmarkLabels(
		points,
		size,
		nodes.flatMap((n, i) => (n.id === selected || pair?.includes(n.id) ? [i] : []))
	);
	const linked = labels.filter((p) => pair?.includes(nodes[p.i]?.id));
	return (
		<div className="isle" style={{ width: size, height: size }}>
			{failed ? (
				<Mountain size={size * 0.48} fill={island.color} />
			) : (
				<canvas
					ref={canvas}
					aria-hidden="true"
					onPointerDown={(event) => {
						if (!open) return;
						drag.current = { x: event.clientX, start: event.clientX, moved: false };
						event.currentTarget.setPointerCapture(event.pointerId);
					}}
					onPointerMove={(event) => {
						if (drag.current === null) return;
						const dx = event.clientX - drag.current.x;
						if (Math.abs(event.clientX - drag.current.start) > 5) drag.current.moved = true;
						drag.current.x = event.clientX;
						turn((a) => a + dx * 0.012);
					}}
					onPointerUp={(event) => {
						if (!open || !drag.current || drag.current.moved) return;
						const rect = event.currentTarget.getBoundingClientRect();
						const index = scene.pick(
							(event.clientX - rect.left) / size,
							(event.clientY - rect.top) / size
						);
						if (index !== -1) open({ kind: 'node', id: nodes[index].id });
					}}
					onLostPointerCapture={() => {
						drag.current = null;
					}}
				/>
			)}
			{open && !failed && (
				<>
					<svg className="routes" aria-hidden="true">
						{linked.length === 2 && (
							<line
								x1={linked[0].x * size}
								x2={linked[1].x * size}
								y1={linked[0].y * size}
								y2={linked[1].y * size}
								stroke="#3449ab"
								strokeWidth="4"
								strokeDasharray="6 4"
							/>
						)}
						{labels.map((p) => (
							<g key={p.i}>
								<line
									x1={p.x * size}
									y1={p.y * size}
									x2={(p.left ? 0.1 : 0.9) * size}
									y2={p.top * size}
									stroke="#fff"
									strokeWidth="2.5"
								/>
								<circle
									cx={p.x * size}
									cy={p.y * size}
									r="5"
									fill="#364ead"
									stroke="white"
									strokeWidth="2"
								/>
							</g>
						))}
					</svg>
					{labels.map((p) => {
						const node = nodes[p.i];
						if (!node) return null;
						return (
							<button
								key={node.id}
								className="map-name marker"
								aria-pressed={pair ? pair.includes(node.id) : selected === node.id}
								title={node.title}
								style={{ top: p.top * size, left: (p.left ? 0.1 : 0.9) * size }}
								onClick={() => open({ kind: 'node', id: node.id })}
							>
								{node.title}
							</button>
						);
					})}
					<div className="rotate">
						<button aria-label="Rotate left" onClick={() => turn((a) => a - Math.PI / 4)}>
							<RotateCcw />
						</button>
						<button aria-label="Rotate right" onClick={() => turn((a) => a + Math.PI / 4)}>
							<RotateCw />
						</button>
					</div>
				</>
			)}
		</div>
	);
}

function Detail({
	island,
	data,
	selected,
	size,
	open,
	pair,
}: {
	island: WorldIsland;
	data: WorldData;
	selected?: string;
	pair?: (string | undefined)[];
	size: number;
	open: Props['open'];
}) {
	const nodes = useMemo(
		() => data.nodes.filter((n) => n.islandId === island.id),
		[data.nodes, island.id]
	);
	return (
		<div className="detail-isle">
			<Island island={island} nodes={nodes} size={size} selected={selected} pair={pair} open={open} />
		</div>
	);
}

function MapIsland({
	data,
	place,
	size,
	position,
	open,
	highlight,
	active,
}: Props & {
	place: Place;
	size: number;
	position: Point;
	active: boolean;
}) {
	const { island, node, title } = resolve(data, place);
	const nodes = useMemo(() => data.nodes.filter((n) => n.islandId === island?.id), [data.nodes, island]);
	if (!island) return null;
	return (
		<button
			className="map-island"
			data-active={active}
			style={{ left: position.x, top: position.y, width: size, height: size * 0.74 }}
			onMouseEnter={() => highlight(place)}
			onMouseLeave={() => highlight()}
			onFocus={() => highlight(place)}
			onBlur={() => highlight()}
			onClick={() => open(place)}
		>
			<Island island={island} nodes={nodes} selected={node?.id} size={size} />
			<span className="map-name">
				{node && <small>{island.title}</small>}
				{title}
			</span>
		</button>
	);
}

export function WorldCanvas(props: Props) {
	const { data, target, open, hover, highlight } = props;
	const viewport = useRef<HTMLDivElement>(null);
	const [{ width, height }, resize] = useState({ width: 0, height: 0 });
	useLayoutEffect(() => {
		const observer = new ResizeObserver(([entry]) => {
			const { width, height } = entry.contentRect;
			resize({ width, height });
		});
		observer.observe(viewport.current!);
		return () => observer.disconnect();
	}, []);

	const focus = resolve(data, target?.kind === 'connection' ? undefined : target);
	const link = target?.kind === 'connection' && data.connections.find((row) => row.id === target.id);
	const layout = useMemo(
		() =>
			width && height && data.islands.length
				? mapLayout(data.islands, data.connections, width, height)
				: null,
		[data.islands, data.connections, width, height]
	);
	function map() {
		if (!layout) return null;
		const same = link && link.fromIslandId === link.toIslandId ? link : undefined;
		const detail = same ? data.islands.find((i) => i.id === same.fromIslandId) : focus.island;
		if (detail) {
			return (
				<Detail
					key={detail.id}
					data={data}
					island={detail}
					open={open}
					pair={same && [same.fromNodeId, same.toNodeId]}
					selected={hover?.kind === 'node' ? hover.id : focus.node?.id}
					size={Math.min(width * 0.78, height * 0.92, 740)}
				/>
			);
		}
		const { w, h, slots, size } = link
			? {
					w: width,
					h: height,
					size: Math.min(width * 0.4, height * 0.83, 430),
					slots: [0.235, 0.765].map((x) => ({ x: width * x, y: height * 0.46 })),
				}
			: layout;
		const places: Place[] = link
			? ends(link)
			: data.islands.map((row) => ({ kind: 'island', id: row.id }));
		const selected =
			hover?.kind === 'connection' ? data.connections.find((c) => c.id === hover.id) : null;
		const hot = resolve(data, hover?.kind === 'connection' ? undefined : hover).island;
		const route = routeLayout(slots, size, w, h);
		const routes = (link ? [link] : data.connections).flatMap((c) => {
			const a = link ? 0 : data.islands.findIndex((row) => row.id === c.fromIslandId);
			const b = link ? 1 : data.islands.findIndex((row) => row.id === c.toIslandId);
			if (a < 0 || b < 0) return [];
			const start = slots[Math.min(a, b)];
			const end = slots[Math.max(a, b)];
			const { x, y, path } = route(start, end);
			const item = { kind: 'connection' as const, id: c.id };
			const active =
				!!link || c.id === selected?.id || c.fromIslandId === hot?.id || c.toIslandId === hot?.id;
			const label = ends(c)
				.map((p) => resolve(data, p).title)
				.join(' ↔ ');
			return [
				{
					c,
					path,
					x,
					y,
					active,
					label,
					events: {
						onMouseEnter: () => highlight(item),
						onMouseLeave: () => highlight(),
						onClick: () => open(item),
					},
				},
			];
		});
		const roomy = size >= 260 && routes.length <= 5;
		return (
			<div className="map-stage" style={{ width: w, height: h }}>
				<svg className="routes" aria-hidden="true">
					{routes.map(({ c, path, active, events }) => (
						<g key={c.id} data-active={active}>
							<path className="route-edge" d={path} />
							<path className="route-line" d={path} />
							{!link && <path className="route-hit" d={path} {...events} />}
						</g>
					))}
				</svg>
				{places.map((place, i) => {
					const id = resolve(data, place).island?.id;
					const active = hover
						? keyOf(hover) === keyOf(place) ||
							selected?.fromIslandId === id ||
							selected?.toIslandId === id
						: false;
					return (
						<MapIsland
							{...props}
							key={keyOf(place) + i}
							place={place}
							position={slots[i]}
							size={size}
							active={active}
						/>
					);
				})}
				{routes.map(({ c, x, y, label, events, active }) =>
					link ? (
						<span className="bridge" key={c.id} style={{ left: x, top: y }}>
							<Link2 />
						</span>
					) : (
						<button
							key={c.id}
							className="bridge"
							data-active={active}
							style={{ left: x, top: y }}
							aria-label={label + (c.label ? ' — ' + c.label : '')}
							{...events}
							onFocus={events.onMouseEnter}
							onBlur={events.onMouseLeave}
						>
							<Link2 />
							{roomy &&
								c.label &&
								c.fromIslandId !== c.toIslandId &&
								x > 95 &&
								x < w - 95 &&
								routes.every((r) => r.c === c || Math.abs(r.x - x) > 192 || Math.abs(r.y - y) > 44) && (
									<span className="route-caption">{c.label}</span>
								)}
							{selected?.id === c.id && (
								<span
									className="bridge-tip"
									style={{ marginLeft: Math.max(0, 120 - x) - Math.max(0, 120 - (w - x)) }}
								>
									{label}
									{c.label && <small>{c.label}</small>}
								</span>
							)}
						</button>
					)
				)}
			</div>
		);
	}
	return (
		<div ref={viewport} className="map-viewport">
			{map()}
		</div>
	);
}
