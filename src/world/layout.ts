import * as THREE from 'three';

import type { WorldIsland, WorldNode } from '@/types/world';

export function islandPosition(island: WorldIsland, index: number, total: number): THREE.Vector3 {
	if (island.position) {
		return new THREE.Vector3(island.position.x, island.position.y, island.position.z);
	}
	const radius = Math.max(11, total * 3.4);
	const angle = (index / Math.max(total, 1)) * Math.PI * 2 - Math.PI / 2;
	return new THREE.Vector3(
		Math.cos(angle) * radius,
		(index % 2 === 0 ? 0.35 : -0.25),
		Math.sin(angle) * radius
	);
}

export function nodeOffset(node: WorldNode, index: number, total: number): THREE.Vector3 {
	if (node.offset) {
		return new THREE.Vector3(node.offset.x, 0, node.offset.z);
	}
	const radius = 1.55;
	const angle = (index / Math.max(total, 1)) * Math.PI * 2;
	return new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
}

export function priorityCount(nodes: WorldNode[], islandId: string): number {
	return nodes
		.filter((node) => node.islandId === islandId)
		.reduce(
			(sum, node) =>
				sum + node.priorities.filter((item) => item.pinned && !item.completed).length,
			0
		);
}
