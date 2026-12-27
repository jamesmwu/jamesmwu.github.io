import type {
	NodeProgress,
	PriorityItem,
	WorldConnection,
	WorldIsland,
	WorldNode,
	WorldSeed,
	WorldUpdate,
} from '@/types/world';

function asString(value: unknown, fallback = ''): string {
	return typeof value === 'string' ? value : fallback;
}

function asNumber(value: unknown, fallback: number): number {
	return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function asBoolean(value: unknown, fallback = false): boolean {
	return typeof value === 'boolean' ? value : fallback;
}

export function normalizePriorities(value: unknown): PriorityItem[] {
	if (!Array.isArray(value)) return [];
	return value
		.map((item, index) => {
			if (!item || typeof item !== 'object') return null;
			const row = item as Record<string, unknown>;
			const text = asString(row.text).trim();
			if (!text) return null;
			return {
				id: asString(row.id, `priority_${index}`),
				text,
				pinned: asBoolean(row.pinned, true),
				completed: asBoolean(row.completed),
			};
		})
		.filter((item): item is PriorityItem => item !== null);
}

export function normalizeProgress(value: unknown): NodeProgress | null {
	if (!value || typeof value !== 'object') return null;
	const row = value as Record<string, unknown>;
	const kind = asString(row.kind);
	if (kind !== 'bar' && kind !== 'target' && kind !== 'countdown') return null;
	return {
		kind,
		label: asString(row.label) || undefined,
		current: typeof row.current === 'number' ? row.current : undefined,
		target: typeof row.target === 'number' ? row.target : undefined,
		unit: asString(row.unit) || undefined,
		date: asString(row.date) || undefined,
	};
}

export function normalizeIsland(id: string, value: unknown): WorldIsland | null {
	if (!value || typeof value !== 'object') return null;
	const row = value as Record<string, unknown>;
	const title = asString(row.title).trim();
	if (!title) return null;
	const position =
		row.position && typeof row.position === 'object'
			? {
					x: asNumber((row.position as Record<string, unknown>).x, 0),
					y: asNumber((row.position as Record<string, unknown>).y, 0),
					z: asNumber((row.position as Record<string, unknown>).z, 0),
				}
			: undefined;
	return {
		id,
		title,
		biome: asString(row.biome, 'garden'),
		color: asString(row.color, '#7dbe74'),
		accent: asString(row.accent) || undefined,
		position,
		order: asNumber(row.order, 0),
	};
}

export function normalizeNode(id: string, value: unknown): WorldNode | null {
	if (!value || typeof value !== 'object') return null;
	const row = value as Record<string, unknown>;
	const title = asString(row.title).trim();
	const islandId = asString(row.islandId).trim();
	if (!title || !islandId) return null;
	const offset =
		row.offset && typeof row.offset === 'object'
			? {
					x: asNumber((row.offset as Record<string, unknown>).x, 0),
					z: asNumber((row.offset as Record<string, unknown>).z, 0),
				}
			: undefined;
	return {
		id,
		islandId,
		title,
		landmarkType: asString(row.landmarkType, 'crystal'),
		color: asString(row.color) || undefined,
		notes: asString(row.notes) || undefined,
		priorities: normalizePriorities(row.priorities),
		progress: normalizeProgress(row.progress),
		offset,
	};
}

export function normalizeConnection(id: string, value: unknown): WorldConnection | null {
	if (!value || typeof value !== 'object') return null;
	const row = value as Record<string, unknown>;
	const fromIslandId = asString(row.fromIslandId).trim();
	const toIslandId = asString(row.toIslandId).trim();
	if (!fromIslandId || !toIslandId) return null;
	return {
		id,
		fromIslandId,
		toIslandId,
		fromNodeId: asString(row.fromNodeId) || undefined,
		toNodeId: asString(row.toNodeId) || undefined,
		label: asString(row.label, 'Connection'),
		color: asString(row.color) || undefined,
	};
}

export function normalizeUpdate(id: string, value: unknown): WorldUpdate | null {
	if (!value || typeof value !== 'object') return null;
	const row = value as Record<string, unknown>;
	const islandId = asString(row.islandId).trim();
	const title = asString(row.title).trim();
	if (!islandId || !title) return null;
	return {
		id,
		islandId,
		nodeId: asString(row.nodeId) || undefined,
		title,
		body: asString(row.body),
		source: asString(row.source, 'grokbot'),
		createdAt: asString(row.createdAt, new Date().toISOString()),
		dismissed: asBoolean(row.dismissed),
	};
}

export function parseWorldSeed(raw: unknown): WorldSeed {
	if (!raw || typeof raw !== 'object') {
		throw new Error('Seed must be a JSON object.');
	}
	const row = raw as Record<string, unknown>;
	const islands = Array.isArray(row.islands)
		? row.islands
				.map((item, index) => {
					const id =
						item && typeof item === 'object' && 'id' in item
							? asString((item as { id: unknown }).id, `island_${index}`)
							: `island_${index}`;
					return normalizeIsland(id, item);
				})
				.filter((item): item is WorldIsland => item !== null)
		: [];
	const nodes = Array.isArray(row.nodes)
		? row.nodes
				.map((item, index) => {
					const id =
						item && typeof item === 'object' && 'id' in item
							? asString((item as { id: unknown }).id, `node_${index}`)
							: `node_${index}`;
					return normalizeNode(id, item);
				})
				.filter((item): item is WorldNode => item !== null)
		: [];
	const connections = Array.isArray(row.connections)
		? row.connections
				.map((item, index) => {
					const id =
						item && typeof item === 'object' && 'id' in item
							? asString((item as { id: unknown }).id, `connection_${index}`)
							: `connection_${index}`;
					return normalizeConnection(id, item);
				})
				.filter((item): item is WorldConnection => item !== null)
		: [];
	const updates = Array.isArray(row.updates)
		? row.updates
				.map((item, index) => {
					const id =
						item && typeof item === 'object' && 'id' in item
							? asString((item as { id: unknown }).id, `update_${index}`)
							: `update_${index}`;
					return normalizeUpdate(id, item);
				})
				.filter((item): item is WorldUpdate => item !== null)
		: [];

	if (islands.length === 0) {
		throw new Error('Seed must include at least one island.');
	}

	const config =
		row.config && typeof row.config === 'object'
			? {
					title: asString((row.config as Record<string, unknown>).title) || undefined,
					webhookUrl:
						asString((row.config as Record<string, unknown>).webhookUrl) || undefined,
				}
			: undefined;

	return { config, islands, nodes, connections, updates };
}
