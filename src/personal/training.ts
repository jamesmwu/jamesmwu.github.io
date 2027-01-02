import {
	exercises,
	exerciseKey,
	localDay,
	type Lift,
	type Session,
} from './model.ts';

export type SetRow = Pick<Lift, 'weight' | 'reps'> & {
	loggedAt: number | null;
};
export type Exercise = { name: string; sets: SetRow[] };
export type Workout = { session: Session; groups: Exercise[] };

export function addRow(previous?: SetRow): SetRow {
	return {
		weight: previous?.weight || '',
		reps: previous?.reps || '',
		loggedAt: null,
	};
}

export function blankExercise(): Exercise {
	return { name: '', sets: [addRow()] };
}

export function openWorkout(session: Session): Workout {
	const groups = exercises(session.lifts).map((g) => ({
		name: g.name,
		sets: g.sets.flatMap((l) =>
			Array.from({ length: Number(l.sets) }, () => ({
				weight: l.weight,
				reps: l.reps,
				loggedAt: null,
			})),
		),
	}));
	return { session, groups: groups.length ? groups : [blankExercise()] };
}

export function newWorkout(
	id: string,
	template?: Session,
	date = localDay(),
	unit = 'lb',
): Workout {
	return openWorkout({
		id,
		created: Date.now(),
		title: template?.title || '',
		date,
		run: false,
		unit: template?.unit || unit,
		lifts: template?.lifts || [],
	});
}

export function completedSets(workout: Workout) {
	return workout.groups.flatMap((g) =>
		g.sets.filter((s) => s.loggedAt !== null),
	);
}

export function toSession(workout: Workout, live: boolean): Session {
	const lifts = workout.groups.flatMap((g) =>
		g.sets
			.filter((row) => !live || row.loggedAt !== null)
			.map(({ weight, reps }) => ({
				weight,
				reps,
				name: g.name.trim(),
				sets: '1',
			})),
	);
	const names = new Set(lifts.map((l) => l.name));
	return {
		...workout.session,
		lifts,
		title:
			workout.session.title.trim() ||
			(names.size === 1 ? lifts[0].name : 'Strength training'),
	};
}

export function previousLifts(name: string, history: Session[]) {
	const key = exerciseKey(name);
	if (!key) return;
	for (const session of history) {
		const matching = session.lifts?.filter((l) => exerciseKey(l.name) === key);
		if (matching?.length)
			return {
				date: session.date,
				sets: exercises(matching)[0].sets,
				unit: session.unit,
			};
	}
}

// Older runs may have either minutes:seconds or hours:minutes:seconds.
export function runFields(time = '') {
	const [seconds = '', minutes = '', hours = ''] = time.split(':').reverse();
	return { hours, minutes, seconds };
}

export function runTime({
	hours,
	minutes,
	seconds,
}: ReturnType<typeof runFields>) {
	const h = Number(hours),
		m = Number(minutes),
		s = Number(seconds);
	if (
		![h, m, s].every((n) => Number.isSafeInteger(n) && n >= 0) ||
		s >= 60 ||
		(h && m >= 60) ||
		!(h || m || s)
	)
		return '';
	const pad = (n: number) => String(n).padStart(2, '0');
	return (h ? h + ':' : '') + pad(m) + ':' + pad(s);
}
