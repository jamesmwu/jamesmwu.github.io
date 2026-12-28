import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addTasks, applyChanges, emptyWorld, moveTask, outline } from '../src/world/worldModel.ts';
import { readBranch, writeBranch } from '../src/world/normalize.ts';
import { appearance, landscape } from '../src/world/landscapes.ts';
import { arrange } from '../src/world/layout.ts';

const islands = [
	{ id: 'a', title: 'Music', order: 1 },
	{ id: 'b', title: 'Japan trip', order: 2 },
];

test('starts empty and permits tasks directly on islands', () => {
	assert.deepEqual(emptyWorld, { islands: [], tasks: [] });
	const tasks = addTasks('Buy tickets', 'b');
	const tree = outline(applyChanges(emptyWorld, { islands, tasks }));
	assert.equal(tree.count, 1);
	assert.deepEqual(tree.groups[1].open, tasks);
});

test('only unfinished leaves are actionable and siblings share a path', () => {
	const tasks = addTasks('Plan\n  Book train\n  Visit\n    Kyoto\n  Pack\nCall Alice', 'b');
	const tree = outline({ islands, tasks });
	assert.deepEqual(
		tree.groups[1].open.map((t) => t.title),
		['Call Alice', 'Book train', 'Pack', 'Kyoto']
	);
	assert.deepEqual(
		tree.parents(tasks[3]).map((t) => t.title),
		['Plan', 'Visit']
	);
	const done = applyChanges(
		{ islands, tasks },
		{ tasks: tree.groups[1].open.map((t) => ({ ...t, completed: true })) }
	);
	assert.equal(outline(done).count, 0);
	assert.equal(outline(applyChanges(done, { tasks: [tasks[3]] })).count, 1);
});

test('a subtask replaces its parent in the list at any depth', () => {
	const tasks = addTasks('Root', 'a');
	for (let i = 0; i < 150; i++) tasks.push(...addTasks('Step ' + i, 'a', tasks.at(-1)!.id));
	const tree = outline({ islands, tasks });
	assert.deepEqual(tree.groups[0].open, [tasks.at(-1)]);
	assert.equal(tree.parents(tasks.at(-1)!).length, 150);
	const packed = writeBranch(tree.branch(tasks[0]));
	const restored = readBranch(tasks[0].id, packed);
	assert.equal(outline({ islands, tasks: restored }).count, 1);
	assert.equal(restored.at(-1)?.parentId, tasks.at(-2)?.id);
});

test('moves a subtree between islands, rejects cycles, deletes only its descendants', () => {
	const tasks = addTasks('Concert\n  Pack\n    Violin\nPractice', 'a');
	const [root, pack, violin] = tasks;
	const tree = outline({ islands, tasks });
	assert.throws(() => moveTask(tree, root, 'a', violin.id));
	const moved = applyChanges({ islands, tasks }, { tasks: moveTask(tree, pack, 'b', null) });
	const after = outline(moved);
	assert.equal(after.byId.get(violin.id)?.islandId, 'b');
	assert.deepEqual(
		after.groups[0].open.map((t) => t.title),
		['Concert', 'Practice']
	);
	assert.deepEqual(
		after.groups[1].open.map((t) => t.title),
		['Violin']
	);
	const removed = applyChanges(moved, { removeIsland: 'b' });
	assert.deepEqual(
		removed.tasks.map((t) => t.title),
		['Concert', 'Practice']
	);
});

test('legacy project documents stay folders and retain original task status and notes', () => {
	const raw = {
		islandId: 'a',
		title: 'Archive',
		notes: 'Keep',
		priorities: [
			{ id: 'p1', text: 'Finished', completed: true },
			{ id: 'p2', text: 'Next', completed: false, pinned: true },
		],
	};
	const tasks = readBranch('project', raw);
	const tree = outline({ islands, tasks });
	assert.equal(tree.count, 1);
	assert.equal(tree.groups[0].open[0].title, 'Next');
	const restored = readBranch('project', writeBranch(tree.branch(tasks[0])));
	assert.deepEqual(restored, tree.branch(tasks[0]));
	assert.equal(outline({ islands, tasks: restored.slice(0, 1) }).count, 0);
});

test('generation is stable, follows the name, and respects overrides', () => {
	assert.equal(landscape(islands[0]).id, 'music');
	assert.equal(landscape(islands[1]).id, 'grove');
	assert.equal(landscape({ ...islands[1], inspiration: 'snowy mountain' }).id, 'summit');
	assert.equal(landscape({ ...islands[1], style: 'coast' }).id, 'coast');
	assert.deepEqual(appearance(islands[0]), appearance({ ...islands[0] }));
	assert.notEqual(appearance(islands[0]).seed, appearance({ ...islands[0], id: 'other' }).seed);
});

test('the shared scene separates islands and expands framing as the world grows', () => {
	for (const aspect of [0.5, 1, 2]) {
		const { positions, distance } = arrange(35, aspect);
		assert.equal(new Set(positions.map((p) => JSON.stringify(p))).size, 35);
		assert.ok(distance > arrange(1, aspect).distance);
	}
});
