import test from 'node:test';
import assert from 'node:assert/strict';
import {
	exercises,
	lines,
	localDay,
	pace,
	progressOf,
	scale,
	setCount,
	volume,
} from '../src/personal/model.ts';

test('scales leading kitchen amounts without changing the saved lines', () => {
	const original = lines('  - 1 1/2 cups water\r\n\n• ½ tsp salt\n250g flour');
	assert.deepEqual(
		original.map((s) => scale(s, 2)),
		['3 cups water', '1 tsp salt', '500g flour'],
	);
	assert.equal(scale('1/2 tsp salt', 1.5), '¾ tsp salt');
	assert.equal(scale('1½ tbsp butter', 0.5), '¾ tbsp butter');
	assert.equal(scale('0.75 cup rice', 2), '1½ cup rice');
	assert.equal(scale(original[0], 1), '1 1/2 cups water');
});

test('keeps ranges, text and package sizes intact', () => {
	for (const line of [
		'1–2 lemons',
		'1 to 2 onions',
		'Salt to taste',
		'2 x 400g cans',
		'1/0 tsp',
	]) {
		assert.equal(scale(line, 3), line);
	}
});

test('computes pace in the logged unit with minute rollover', () => {
	assert.equal(pace('26:10', '3.1'), '8:26');
	assert.equal(pace('1:30:00', '15'), '6:00');
	assert.equal(pace('23:59', '3'), '8:00');
	assert.equal(pace('', ''), '—');
});

test('old grouped lifts and individual sets give the same summary', () => {
	const set = { name: 'Bench press', sets: '1', reps: '8', weight: '125' };
	const grouped = [{ ...set, sets: '3' }];
	const singles = [set, set, set];
	assert.deepEqual(exercises(singles), exercises(grouped));
	assert.equal(setCount(singles), 3);
	assert.equal(volume(singles), volume(grouped));
	assert.equal(volume(singles), 3000);
	assert.equal(set.sets, '1');
});

test('keeps distinct weights, reps, and bodyweight exercises', () => {
	const lifts = [
		{ name: 'Press', sets: '1', reps: '8', weight: '130' },
		{ name: 'Press', sets: '1', reps: '6', weight: '135' },
		{ name: 'Pull up', sets: '2', reps: '6', weight: '' },
	];
	assert.equal(exercises(lifts).length, 2);
	assert.equal(exercises(lifts)[0].sets.length, 2);
	assert.equal(setCount(lifts), 4);
	assert.equal(volume(lifts), 1850);
});

test('numeric goals cross their target, keep the completion date and reopen', () => {
	const goal = { title: 'Read', id: 'one', created: 1, target: 24 };
	assert.equal(progressOf(goal, 23).done, false);
	const complete = progressOf(goal, 24);
	assert.equal(complete.done, true);
	assert.equal(complete.finished, localDay());
	assert.equal(
		progressOf({ ...complete, finished: '2026-02-14' }, 25).finished,
		'2026-02-14',
	);
	assert.equal(progressOf(complete, 22).finished, '');
});

test('existing one-time goals still toggle', () => {
	const goal = { id: 'two', created: 2, title: 'Finish', done: false };
	assert.equal(progressOf(goal, 1).done, true);
	assert.equal(progressOf(progressOf(goal, 1), 0).done, false);
});
