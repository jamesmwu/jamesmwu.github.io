import { useCallback, useMemo, useState } from 'react';

import { DEMO_WORLD } from '@/constants/demoWorld';
import type {
	WorldApi,
	WorldConfig,
	WorldConnection,
	WorldData,
	WorldIsland,
	WorldNode,
	WorldSeed,
	WorldUpdate,
} from '@/types/world';

function cloneWorld(data: WorldData): WorldData {
	return structuredClone(data);
}

export function useDemoWorld(): WorldApi {
	const [data, setData] = useState<WorldData>(() => cloneWorld(DEMO_WORLD));

	const saveConfig = useCallback(async (config: WorldConfig) => {
		setData((prev) => ({ ...prev, config: { ...prev.config, ...config } }));
	}, []);

	const saveIsland = useCallback(async (island: WorldIsland) => {
		setData((prev) => {
			const exists = prev.islands.some((item) => item.id === island.id);
			return {
				...prev,
				islands: exists
					? prev.islands.map((item) => (item.id === island.id ? island : item))
					: [...prev.islands, island],
			};
		});
	}, []);

	const deleteIsland = useCallback(async (id: string) => {
		setData((prev) => ({
			...prev,
			islands: prev.islands.filter((item) => item.id !== id),
			nodes: prev.nodes.filter((item) => item.islandId !== id),
			connections: prev.connections.filter(
				(item) => item.fromIslandId !== id && item.toIslandId !== id
			),
			updates: prev.updates.filter((item) => item.islandId !== id),
		}));
	}, []);

	const saveNode = useCallback(async (node: WorldNode) => {
		setData((prev) => {
			const exists = prev.nodes.some((item) => item.id === node.id);
			return {
				...prev,
				nodes: exists
					? prev.nodes.map((item) => (item.id === node.id ? node : item))
					: [...prev.nodes, node],
			};
		});
	}, []);

	const deleteNode = useCallback(async (id: string) => {
		setData((prev) => ({
			...prev,
			nodes: prev.nodes.filter((item) => item.id !== id),
			connections: prev.connections.filter(
				(item) => item.fromNodeId !== id && item.toNodeId !== id
			),
		}));
	}, []);

	const saveConnection = useCallback(async (connection: WorldConnection) => {
		setData((prev) => {
			const exists = prev.connections.some((item) => item.id === connection.id);
			return {
				...prev,
				connections: exists
					? prev.connections.map((item) =>
							item.id === connection.id ? connection : item
						)
					: [...prev.connections, connection],
			};
		});
	}, []);

	const deleteConnection = useCallback(async (id: string) => {
		setData((prev) => ({
			...prev,
			connections: prev.connections.filter((item) => item.id !== id),
		}));
	}, []);

	const saveUpdate = useCallback(async (update: WorldUpdate) => {
		setData((prev) => {
			const exists = prev.updates.some((item) => item.id === update.id);
			return {
				...prev,
				updates: exists
					? prev.updates.map((item) => (item.id === update.id ? update : item))
					: [...prev.updates, update],
			};
		});
	}, []);

	const importSeed = useCallback(async (seed: WorldSeed) => {
		setData({
			config: seed.config ?? {},
			islands: seed.islands,
			nodes: seed.nodes,
			connections: seed.connections,
			updates: seed.updates ?? [],
		});
	}, []);

	return useMemo(
		() => ({
			data,
			loading: false,
			empty: data.islands.length === 0,
			error: null,
			saveConfig,
			saveIsland,
			deleteIsland,
			saveNode,
			deleteNode,
			saveConnection,
			deleteConnection,
			saveUpdate,
			importSeed,
		}),
		[
			data,
			saveConfig,
			saveIsland,
			deleteIsland,
			saveNode,
			deleteNode,
			saveConnection,
			deleteConnection,
			saveUpdate,
			importSeed,
		]
	);
}
