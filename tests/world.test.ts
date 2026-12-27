import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
	ends,
	linksFor,
	makeLink,
	newProject,
	resolve,
	starter,
	suggestions,
	tasks,
	withoutTarget,
} from '../src/world/worldModel.ts';
import { landmarkLabels, mapLayout, projectPositions, routeLayout } from '../src/world/layout.ts';
import type { Place } from '../src/world/worldModel.ts';
import { parseWorldSeed } from '../src/world/normalize.ts';

test('the starter is self-contained, with navigable links at both levels', () => {
	const data = starter();
	assert.equal(data.islands.length, 3);
	assert.equal(data.connections.length, 2);
	for (const link of data.connections) {
		for (const place of ends(link)) {
			const { island, node } = resolve(data, place);
			assert.ok(island && node && node.priorities.length);
			assert.ok(linksFor(data, place).includes(link));
			assert.ok(linksFor(data, { kind: 'island', id: island.id }).includes(link));
		}
	}
});

test('connection edits preserve IDs, retarget endpoints, and prevent reversed duplicates', () => {
	const data = starter();
	const link = data.connections[0];
	const [a, b] = ends(link);
	assert.throws(() => makeLink(data, b, a, ''), /already connected/);
	assert.throws(() => makeLink(data, a, a, ''), /different/);
	const island: Place = { kind: 'island', id: data.islands[1].id };
	const edited = makeLink(data, a, island, ' updated ', link);
	assert.equal(edited.id, link.id);
	assert.equal(edited.toNodeId, undefined);
	assert.deepEqual(ends(edited), [a, island]);
	assert.equal(edited.label, 'updated');
});

test('multiline tasks and mentions create suggestions without auto-linking', () => {
	const data = starter();
	const other = newProject(data.islands[0], 'Site (v2)', 1);
	data.nodes.push(other);
	const project = data.nodes[0];
	project.priorities = tasks('1. Check SITE (v2)\r\n- Plan trip\n\n');
	assert.deepEqual(
		project.priorities.map((p) => p.text),
		['Check SITE (v2)', 'Plan trip']
	);
	assert.deepEqual(suggestions(data, project), [other]);
	assert.equal(data.connections.length, 2);
	data.connections.push(
		makeLink(data, { kind: 'node', id: other.id }, { kind: 'node', id: project.id }, '')
	);
	assert.deepEqual(suggestions(data, project), []);
});

test('removing a project cleans up its links and updates without removing its island', () => {
	const data = starter();
	const [project] = ends(data.connections[0]);
	data.updates.push({
		id: 'u',
		nodeId: project.id,
		islandId: data.islands[0].id,
		title: 'Task',
		body: '',
		source: 'test',
		createdAt: '',
		dismissed: false,
	});
	const next = withoutTarget(data, project);
	assert.equal(next.updates.length, 0);
	assert.deepEqual(next.connections, [data.connections[1]]);
	assert.equal(next.islands.length, 3);
	const after = withoutTarget(next, { kind: 'island', id: data.islands[2].id });
	assert.equal(after.connections.length, 0);
	assert.deepEqual(after.nodes, [data.nodes[1]]);
});

test('the map fits phone and desktop viewports with separate click targets', () => {
	const data = starter();
	for (const [width, height] of [
		[390, 330],
		[1120, 810],
	]) {
		const { w, h, size, slots } = mapLayout(data.islands, data.connections, width, height);
		assert.equal(w, width);
		assert.equal(h, height);
		const route = routeLayout(slots, size, w, h);
		const a = route(slots[0], slots[1]);
		const b = route(slots[0], slots[1]);
		assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 40);
	}
	const points = projectPositions(data.nodes);
	assert.equal(points.length, data.nodes.length);
	const labels = landmarkLabels(Array(24).fill({ x: 0.5, y: 0.5 }), 290, [20]);
	assert.ok(labels.some((label) => label.i === 20));
	for (const label of labels) {
		assert.ok(label.top >= 0 && label.top <= 1);
	}
});

test('legacy world JSON with custom landmarks remains usable', () => {
	const seed = parseWorldSeed({
		islands: [{ id: 'a', title: 'A' }],
		nodes: [{ id: 'n', islandId: 'a', title: 'N', landmarkType: 'house', offset: { x: 0.2, z: 1 } }],
	});
	assert.equal(seed.nodes[0].landmarkType, 'house');
	assert.deepEqual(projectPositions(seed.nodes), [{ x: 0.2, y: 1 }]);
	assert.throws(() => parseWorldSeed({}), /island/);
});
