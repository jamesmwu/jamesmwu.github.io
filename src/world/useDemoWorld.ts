import { useState } from 'react';

import { DEMO_WORLD } from '@/constants/demoWorld';
import type { WorldApi, WorldData } from '@/types/world';
import { withoutTarget } from './worldModel';

function upsert<T extends { id: string }>(existing: T[], incoming: T[] = []) {
	const rows = new Map(existing.map((row) => [row.id, row]));
	incoming.forEach((row) => rows.set(row.id, row));
	return Array.from(rows.values());
}

export function useDemoWorld(): WorldApi {
	const [data, setData] = useState<WorldData>(DEMO_WORLD);
	return {
		data,
		loading: false,
		empty: !data.islands.length,
		error: null,
		async save(changes) {
			setData((prev) => ({
				config: { ...prev.config, ...changes.config },
				islands: upsert(prev.islands, changes.islands).sort((a, b) => a.order - b.order),
				nodes: upsert(prev.nodes, changes.nodes),
				connections: upsert(prev.connections, changes.connections),
				updates: upsert(prev.updates, changes.updates),
			}));
		},
		async remove(target) {
			setData((prev) => withoutTarget(prev, target));
		},
	};
}
