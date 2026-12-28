import type { Island, Task } from '../types/world.ts';

type Fields = Record<string, unknown>;
const text = (v: unknown) => (typeof v === 'string' ? v : '');
const order = (v: unknown, fallback = 0) => (typeof v === 'number' ? v : fallback);

export function readIsland(id: string, raw: Fields): Island {
	return {
		id,
		title: text(raw.title),
		order: order(raw.order),
		inspiration: text(raw.inspiration),
		style: text(raw.style),
	};
}

// Each top-level task owns a flat list of descendants. This also reads original
// project documents without migrating or writing anything on sign-in.
export function readBranch(id: string, raw: Fields): Task[] {
	const islandId = text(raw.islandId);
	const root: Task = {
		id,
		title: text(raw.title),
		islandId,
		parentId: null,
		folder: raw.kind !== 'task',
		completed: raw.completed === true,
		order: order(raw.order),
		notes: text(raw.notes),
		pinned: raw.pinned === true,
	};
	const result = [root];
	const ids = new Set([id]);
	if (Array.isArray(raw.priorities)) {
		for (const [i, item] of raw.priorities.entries()) {
			if (!item || typeof item !== 'object' || !text(item.text).trim()) continue;
			const key = raw.treeVersion === 1 ? text(item.id) : 'legacy_' + id + '_' + i;
			if (!key || ids.has(key)) continue;
			// Parents are written before children. Broken references fall back to the root.
			const parent = text(item.parentId);
			result.push({
				id: key,
				title: item.text,
				islandId,
				parentId: ids.has(parent) ? parent : id,
				completed: item.completed === true,
				order: order(item.order, i),
				pinned: item.pinned === true,
				notes: text(item.notes),
				folder: item.folder === true,
			});
			ids.add(key);
		}
	}
	return result;
}

export function writeBranch([root, ...children]: Task[]) {
	return {
		title: root.title,
		islandId: root.islandId,
		kind: root.folder ? 'folder' : 'task',
		treeVersion: 1,
		order: root.order,
		completed: root.completed,
		notes: root.notes ?? '',
		pinned: !!root.pinned,
		priorities: children.map(({ id, title, parentId, completed, order, pinned, notes, folder }) => ({
			id,
			text: title,
			parentId,
			completed,
			order,
			pinned: !!pinned,
			notes: notes ?? '',
			folder: !!folder,
		})),
	};
}
