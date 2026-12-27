import { createId } from '../lib/ids.ts';
import type { WorldConnection, WorldData, WorldIsland, WorldNode, WorldTarget } from '../types/world';

export type Place = Exclude<WorldTarget, { kind: 'connection' }>;

export function withoutTarget(data: WorldData, target: WorldTarget): WorldData {
	const islandId = target.kind === 'island' ? target.id : null;
	const nodeId = target.kind === 'node' ? target.id : null;
	return {
		...data,
		islands: data.islands.filter((row) => row.id !== islandId),
		nodes: data.nodes.filter((row) => row.islandId !== islandId && row.id !== nodeId),
		connections: data.connections.filter(
			(row) =>
				!(target.kind === 'connection' && row.id === target.id) &&
				row.fromIslandId !== islandId &&
				row.toIslandId !== islandId &&
				row.fromNodeId !== nodeId &&
				row.toNodeId !== nodeId
		),
		updates: data.updates.filter((row) => row.islandId !== islandId && row.nodeId !== nodeId),
	};
}

export function ends(link: WorldConnection): [Place, Place] {
	return [
		link.fromNodeId ? { kind: 'node', id: link.fromNodeId } : { kind: 'island', id: link.fromIslandId },
		link.toNodeId ? { kind: 'node', id: link.toNodeId } : { kind: 'island', id: link.toIslandId },
	];
}

export function keyOf(place: WorldTarget) {
	return place.kind + ':' + place.id;
}

export function resolve(data: WorldData, place?: Place) {
	const node = place?.kind === 'node' ? data.nodes.find((row) => row.id === place.id) : undefined;
	const id = place?.kind === 'island' ? place.id : node?.islandId;
	const island = data.islands.find((row) => row.id === id);
	return { island, node, title: node?.title ?? island?.title ?? 'Missing item' };
}

export function linksFor(data: WorldData, place?: Place) {
	if (!place) return data.connections;
	return data.connections.filter((link) =>
		place.kind === 'island'
			? link.fromIslandId === place.id || link.toIslandId === place.id
			: link.fromNodeId === place.id || link.toNodeId === place.id
	);
}

export function connected(data: WorldData, a: Place, b: Place, except?: string) {
	return data.connections.some((link) => {
		if (link.id === except) return false;
		const keys = ends(link).map(keyOf);
		return keys.includes(keyOf(a)) && keys.includes(keyOf(b));
	});
}

export function makeLink(
	data: WorldData,
	a: Place,
	b: Place,
	label: string,
	previous?: WorldConnection
): WorldConnection {
	const from = resolve(data, a);
	const to = resolve(data, b);
	if (!from.island || !to.island || keyOf(a) === keyOf(b))
		throw new Error('Choose two different places.');
	if (connected(data, a, b, previous?.id)) throw new Error('These are already connected.');
	return {
		id: previous?.id ?? createId('link'),
		label: label.trim(),
		color: previous?.color,
		fromIslandId: from.island.id,
		fromNodeId: from.node?.id,
		toIslandId: to.island.id,
		toNodeId: to.node?.id,
	};
}

const themes = [
	{ biome: 'studio', color: '#ffb05e', types: ['workshop', 'tower', 'rocket'] },
	{ biome: 'garden', color: '#84cf80', types: ['cottage', 'park', 'lantern'] },
	{ biome: 'peak', color: '#89c8cf', types: ['mountain', 'track', 'pavilion'] },
	{ biome: 'harbor', color: '#89a8f4', types: ['lighthouse', 'observatory', 'house'] },
];

export function newIsland(data: WorldData, title: string): WorldIsland {
	const order = Math.max(0, ...data.islands.map((row) => row.order)) + 1;
	const { biome, color } = themes[(order - 1) % themes.length];
	return { id: createId('island'), title, order, biome, color };
}

export function lines(text: string) {
	return text
		.split(/\r?\n/)
		.map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, '').trim())
		.filter(Boolean);
}

export function tasks(text: string) {
	return lines(text).map((text) => ({ id: createId('task'), text, completed: false, pinned: false }));
}

export function newProject(island: WorldIsland, title: string, index: number, list = ''): WorldNode {
	const types = themes.find((theme) => theme.biome === island.biome)?.types ?? [
		'tree',
		'flag',
		'crystal',
	];
	return {
		id: createId('project'),
		islandId: island.id,
		title,
		landmarkType: types[index % types.length],
		priorities: tasks(list),
	};
}

// Only suggest explicit mentions in notes or tasks. Never persist an inferred relationship.
export function suggestions(data: WorldData, node: WorldNode) {
	function mentions(source: WorldNode, title: string) {
		if (title.length < 3) return false;
		const escaped = title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
		const match = new RegExp('(?:^|[^\\p{L}\\p{N}])' + escaped + '(?![\\p{L}\\p{N}])', 'iu');
		return [source.notes, ...source.priorities.map((item) => item.text)].some(
			(text) => text && match.test(text)
		);
	}
	return data.nodes.filter(
		(other) =>
			other.id !== node.id &&
			(mentions(node, other.title) || mentions(other, node.title)) &&
			!connected(data, { kind: 'node', id: node.id }, { kind: 'node', id: other.id })
	);
}

export function starter() {
	const data: WorldData = { islands: [], nodes: [], connections: [], updates: [], config: {} };
	for (const [title, project, list] of [
		['Work', 'Weekly plan', 'Choose this week’s top priority'],
		['Home', 'Meal prep', 'Write a shopping list'],
		['Health', 'Running', 'Plan a short run'],
	]) {
		const island = newIsland(data, title);
		data.islands.push(island);
		data.nodes.push(newProject(island, project, 0, list));
	}
	const [work, home, health] = data.nodes.map((node) => ({ kind: 'node' as const, id: node.id }));
	data.connections.push(
		makeLink(data, work, health, 'Make time for runs'),
		makeLink(data, home, health, 'Plan post-run meals')
	);
	return data;
}
