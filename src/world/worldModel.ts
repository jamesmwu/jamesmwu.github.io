import { createId } from '../lib/ids.ts';
import type { Changes, Task, World } from '../types/world.ts';

export const emptyWorld: World = { islands: [], tasks: [] };

export function applyChanges(data: World, changes: Changes): World {
	const islands = new Map(data.islands.map((island) => [island.id, island]));
	const tasks = new Map(data.tasks.map((task) => [task.id, task]));
	for (const island of changes.islands ?? []) islands.set(island.id, island);
	for (const task of changes.tasks ?? []) tasks.set(task.id, task);
	for (const id of changes.removeTasks ?? []) tasks.delete(id);
	if (changes.removeIsland) {
		islands.delete(changes.removeIsland);
		for (const task of tasks.values()) if (task.islandId === changes.removeIsland) tasks.delete(task.id);
	}
	return { islands: [...islands.values()], tasks: [...tasks.values()] };
}

// Derive the only actionable list from the hierarchy. A finished child still counts
// as a child, so finishing the last step never makes its parent reappear.
export function outline(data: World) {
	const byId = new Map(data.tasks.map((task) => [task.id, task]));
	const children = new Map<string, Task[]>();
	const roots = new Map<string, Task[]>();
	const ordered = [...data.tasks].sort(
		(a, b) => Number(!!b.pinned) - Number(!!a.pinned) || a.order - b.order
	);
	for (const task of ordered) {
		const bucket = task.parentId ? children : roots;
		const id = task.parentId ?? task.islandId;
		if (!bucket.has(id)) bucket.set(id, []);
		bucket.get(id)!.push(task);
	}
	function branch(root: Task) {
		const stack = [root];
		const rows: Task[] = [];
		while (stack.length) {
			const task = stack.pop()!;
			rows.push(task);
			const next = children.get(task.id);
			if (next) for (let i = next.length - 1; i >= 0; i--) stack.push(next[i]);
		}
		return rows;
	}
	function parents(row: Task) {
		const path = [];
		let parent = row.parentId && byId.get(row.parentId);
		while (parent) {
			path.push(parent);
			parent = parent.parentId && byId.get(parent.parentId);
		}
		return path.reverse();
	}
	const groups = data.islands.map((island) => {
		const all = (roots.get(island.id) ?? []).flatMap(branch);
		// Keep all siblings together under their path, with direct island tasks first.
		const buckets = new Map<string | null, Task[]>([[null, []]]);
		for (const row of all) {
			if (row.completed || row.folder || children.has(row.id)) continue;
			if (!buckets.has(row.parentId)) buckets.set(row.parentId, []);
			buckets.get(row.parentId)!.push(row);
		}
		const open = [...buckets.values()].flat();
		return { island, all, open };
	});
	return {
		byId,
		branch,
		children,
		parents,
		groups,
		count: groups.reduce((n, g) => n + g.open.length, 0),
	};
}

export type Outline = ReturnType<typeof outline>;

export function addTasks(text: string, islandId: string, parentId: string | null = null) {
	const tasks: Task[] = [];
	const ancestors: { indent: number; id: string }[] = [];
	const now = Date.now();
	for (const raw of text.split(/\r?\n/)) {
		const line = raw.replace(/\t/g, '    ');
		const indent = line.length - line.trimStart().length;
		const title = line
			.trim()
			.replace(/^(?:[-*•]|\d+[.)])\s+/, '')
			.replace(/^\[ \]\s+/, '')
			.trim();
		if (!title) continue;
		while (ancestors.length && ancestors.at(-1)!.indent >= indent) ancestors.pop();
		const id = createId('task');
		tasks.push({
			id,
			islandId,
			parentId: ancestors.at(-1)?.id ?? parentId,
			title,
			completed: false,
			order: now + tasks.length,
		});
		ancestors.push({ indent, id });
	}
	return tasks;
}

export function moveTask(tree: Outline, task: Task, islandId: string, parentId: string | null) {
	const branch = tree.branch(task);
	if (
		parentId &&
		(tree.byId.get(parentId)?.islandId !== islandId || branch.some((row) => row.id === parentId))
	) {
		throw new Error('Choose another destination.');
	}
	return branch.map((row) =>
		row.id === task.id ? { ...task, islandId, parentId } : { ...row, islandId }
	);
}
