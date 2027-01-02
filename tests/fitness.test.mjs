import assert from 'node:assert/strict';
import test from 'node:test';
import {
	addRow,
	completedSets,
	newWorkout,
	openWorkout,
	previousLifts,
	runFields,
	runTime,
	toSession,
} from '../src/personal/training.ts';
import {
	calories,
	pastedMeal,
	readDate,
	readMeal,
	readWeight,
	weightSeries,
} from '../src/personal/dailyModel.ts';

const session = {
	title: 'Upper',
	date: '2026-01-02',
	unit: 'kg',
	run: false,
	id: 'first',
	created: 10,
	link: 'old',
	lifts: [{ name: 'Press', weight: '35', reps: '6', sets: '3' }],
};

test('repeat copies earlier set values without logging them or reusing Strava links', () => {
	const draft = newWorkout('second', session, '2026-01-04');
	assert.equal(draft.session.id, 'second');
	assert.equal(draft.session.link, undefined);
	assert.equal(draft.session.unit, 'kg');
	assert.equal(draft.groups[0].sets.length, 3);
	assert.equal(completedSets(draft).length, 0);
	assert.equal(toSession(draft, true).lifts.length, 0);
	assert.equal(toSession(openWorkout(session), false).lifts.length, 3);
});

test('restoring a live workout retains all inputs but finishing saves only checked sets', () => {
	const draft = newWorkout('current');
	const group = draft.groups[0];
	group.name = 'Bench press';
	group.sets[0] = { weight: '140', reps: '6', loggedAt: 123 };
	group.sets.push(addRow(group.sets[0]));
	const restored = JSON.parse(JSON.stringify(draft));
	assert.equal(completedSets(restored).length, 1);
	assert.deepEqual(restored.groups[0].sets[1], {
		weight: '140',
		reps: '6',
		loggedAt: null,
	});
	assert.deepEqual(toSession(restored, true).lifts, [
		{ name: 'Bench press', weight: '140', reps: '6', sets: '1' },
	]);
	restored.groups[0].sets[0].loggedAt = null;
	assert.equal(completedSets(restored).length, 0);
});
test('history includes the workout date and uses normalized exercise names', () => {
	assert.deepEqual(previousLifts(' press ', [session]), {
		date: session.date,
		sets: session.lifts,
		unit: 'kg',
	});
	assert.equal(previousLifts('Leg press', [session]), undefined);
});

test('meal links and pasted lines produce the same review data', () => {
	const expected = { title: 'Eggs & rice', value: '450' };
	const params = 'date=2026-02-28&name=Eggs%20%26%20rice&kcal=450';
	assert.deepEqual(readMeal(new URLSearchParams(params)), expected);
	assert.deepEqual(pastedMeal('Eggs & rice | 450 kcal'), expected);
	assert.deepEqual(
		pastedMeal(
			'[Review meal](https://example.com/#fitness/meal?' + params + ')',
		),
		expected,
	);
	assert.equal(readMeal(new URLSearchParams('kcal=-300&name=x')), undefined);
	assert.equal(pastedMeal('An unknown meal'), undefined);
});
test('weight and date imports validate numbers and local dates', () => {
	assert.deepEqual(readWeight(new URLSearchParams('kg=72,25')), {
		value: '72.25',
		unit: 'kg',
	});
	assert.deepEqual(readWeight(new URLSearchParams('lb=160')), {
		value: '160',
		unit: 'lb',
	});
	assert.equal(readWeight(new URLSearchParams('kg=0')), undefined);
	assert.equal(readWeight(new URLSearchParams('lb=NUMBER')), undefined);
	assert.equal(
		readDate(new URLSearchParams('date=2026-02-29'), 'fallback'),
		'fallback',
	);
	assert.equal(
		readDate(new URLSearchParams('date=2024-02-29'), 'fallback'),
		'2024-02-29',
	);
});
test('calories exclude weights and the chart converts mixed units in date order', () => {
	const items = [
		{ kind: 'weight', date: '2026-01-02', value: '100', unit: 'lb' },
		{ kind: 'meal', value: '180' },
		{ kind: 'meal', value: '260' },
		{ kind: 'weight', date: '2026-01-01', unit: 'kg', value: '45' },
	];
	assert.equal(calories(items), 440);
	assert.deepEqual(
		weightSeries(items, 'kg').map((i) => i.value.toFixed(2)),
		['45.00', '45.36'],
	);
});

test('run entry accepts numeric keypads and preserves both saved time formats', () => {
	for (const value of ['22:10', '90:00', '1:04:07']) {
		assert.equal(runTime(runFields(value)), value);
	}
	const empty = runFields();
	assert.equal(runTime(empty), '');
	assert.equal(runTime({ ...empty, minutes: '7', seconds: '3' }), '07:03');
	assert.equal(runTime({ ...empty, seconds: '60' }), '');
	assert.equal(runTime({ ...empty, hours: '1', minutes: '60' }), '');
	assert.equal(runTime({ ...empty, minutes: '0', seconds: '00' }), '');
});
