import { useState } from 'react';
import { Dumbbell, Footprints, Plus, X } from 'lucide-react';
import { exerciseKey, exercises, pace, type Lift, type Session } from './model';
import { Editor } from './Shared';

type SetRow = Pick<Lift, 'reps' | 'weight'>;
type Exercise = { name: string; sets: SetRow[] };
function emptyExercise(): Exercise {
	return { name: '', sets: [{ weight: '', reps: '' }] };
}
function rows(lifts: Lift[]) {
	return lifts.flatMap((l) =>
		Array.from({ length: Number(l.sets) }, () => ({
			weight: l.weight,
			reps: l.reps,
		})),
	);
}
function lastSession(name: string, history: Session[]) {
	const key = exerciseKey(name);
	if (!key) return;
	for (const session of history) {
		const matching = session.lifts?.filter((l) => exerciseKey(l.name) === key);
		if (matching?.length) return { unit: session.unit, sets: rows(matching) };
	}
}

function ExerciseInput({
	exercise,
	change,
	remove,
	history,
	unit,
}: {
	exercise: Exercise;
	change: (e: Exercise) => void;
	remove?: () => void;
	history: Session[];
	unit: string;
}) {
	const { name, sets } = exercise;
	const previous = lastSession(name, history);
	const update = (i: number, patch: Partial<SetRow>) =>
		change({
			name,
			sets: sets.map((row, j) => (j === i ? { ...row, ...patch } : row)),
		});
	return (
		<section className="exercise">
			<div className="exercise-name">
				<input
					aria-label="Exercise"
					placeholder="Exercise name"
					list="exercises"
					required
					pattern=".*\S.*"
					value={name}
					onChange={(e) => change({ name: e.target.value, sets })}
				/>
				{remove && (
					<button
						type="button"
						aria-label="Remove exercise"
						className="icon-btn"
						onClick={remove}
					>
						<X />
					</button>
				)}
			</div>
			<div className="set-row labels">
				<span>Set</span>
				<span>Last time</span>
				<span>Weight ({unit})</span>
				<span>Reps</span>
			</div>
			{sets.map((row, i) => {
				const last = previous?.sets[i];
				return (
					<div className="set-row" key={i}>
						<span>{i + 1}</span>
						<small>
							{last
								? (last.weight
										? last.weight + ' ' + previous.unit + ' × '
										: '') + last.reps
								: '—'}
						</small>
						<input
							type="number"
							inputMode="decimal"
							aria-label={'Set ' + (i + 1) + ' weight'}
							min="0"
							step="any"
							value={row.weight}
							onChange={(e) => update(i, { weight: e.target.value })}
						/>
						<input
							type="number"
							inputMode="numeric"
							aria-label={'Set ' + (i + 1) + ' reps'}
							min="1"
							required
							value={row.reps}
							onChange={(e) => update(i, { reps: e.target.value })}
						/>
						{sets.length > 1 && (
							<button
								type="button"
								className="icon-btn"
								aria-label={'Remove set ' + (i + 1)}
								onClick={() =>
									change({ name, sets: sets.filter((_, j) => i !== j) })
								}
							>
								<X />
							</button>
						)}
					</div>
				);
			})}
			<button
				className="add-set"
				type="button"
				onClick={() => change({ name, sets: [...sets, sets[sets.length - 1]] })}
			>
				<Plus />
				Add set
			</button>
		</section>
	);
}

export default function SessionEditor({
	session,
	history,
	persist,
	busy,
	error,
	close,
}: {
	session: Session;
	history: Session[];
	persist: (s: Session, remove?: boolean) => void;
	busy: boolean;
	error: string;
	close: () => void;
}) {
	const [draft, setDraft] = useState(session);
	const [groups, setGroups] = useState<Exercise[]>(() =>
		session.lifts?.length
			? exercises(session.lifts).map((g) => ({
					name: g.name,
					sets: rows(g.sets),
				}))
			: [emptyExercise()],
	);
	const [weights, setWeights] = useState(
		session.run ? history.find((s) => !s.run)?.unit || 'lb' : session.unit,
	);
	const [distance, setDistance] = useState(
		session.run ? session.unit : history.find((s) => s.run)?.unit || 'mi',
	);
	const editing = history.some((s) => s.id === draft.id);
	const past = history.filter(
		(s) =>
			!s.run &&
			s.id !== draft.id &&
			(s.date < draft.date ||
				(s.date === draft.date && s.created < draft.created)),
	);
	const options = Array.from(
		new Set(past.flatMap((s) => s.lifts?.map((l) => l.name) || [])),
	);
	function patch(change: Partial<Session>) {
		setDraft({ ...draft, ...change });
	}
	function submit() {
		const lifts = groups.flatMap((g) =>
			g.sets.map((row) => ({ ...row, name: g.name.trim(), sets: '1' })),
		);
		const title =
			draft.title.trim() ||
			(draft.run
				? 'Run'
				: groups.length === 1
					? groups[0].name.trim()
					: 'Strength training');
		persist({
			...draft,
			title,
			unit: draft.run ? distance : weights,
			lifts: draft.run ? [] : lifts,
			distance: draft.run ? (draft.distance ?? '') : '',
			time: draft.run ? (draft.time ?? '') : '',
		});
	}
	return (
		<Editor
			title={editing ? 'Edit workout' : 'Log workout'}
			onClose={close}
			busy={busy}
			error={error}
			submit="Save workout"
			onSave={submit}
			onDelete={editing ? () => persist(session, true) : undefined}
		>
			<div className="toggle">
				<button
					type="button"
					aria-pressed={!draft.run}
					onClick={() => patch({ run: false })}
				>
					<Dumbbell />
					Strength
				</button>
				<button
					type="button"
					aria-pressed={draft.run}
					onClick={() => patch({ run: true })}
				>
					<Footprints />
					Run
				</button>
			</div>
			<div className="session-info">
				<label>
					Date
					<input
						type="date"
						required
						value={draft.date}
						onChange={(e) => patch({ date: e.target.value })}
					/>
				</label>
				<label>
					Unit
					<select
						value={draft.run ? distance : weights}
						onChange={(e) =>
							(draft.run ? setDistance : setWeights)(e.target.value)
						}
					>
						{(draft.run ? ['mi', 'km'] : ['lb', 'kg']).map((u) => (
							<option key={u}>{u}</option>
						))}
					</select>
				</label>
			</div>
			<input
				aria-label="Workout name"
				placeholder="Workout name (optional)"
				value={draft.title}
				onChange={(e) => patch({ title: e.target.value })}
			/>
			{draft.run ? (
				<div className="pair">
					<label>
						Distance ({distance})
						<input
							required
							type="number"
							min="0.001"
							step="any"
							inputMode="decimal"
							value={draft.distance ?? ''}
							onChange={(e) => patch({ distance: e.target.value })}
						/>
					</label>
					<label>
						Time
						<input
							required
							placeholder="mm:ss"
							pattern="(?![0:]+$)(?:[0-9]+:[0-5][0-9]|[0-9]+:[0-5][0-9]:[0-5][0-9])"
							title="Enter a positive duration as mm:ss or h:mm:ss"
							value={draft.time ?? ''}
							onChange={(e) => patch({ time: e.target.value })}
						/>
					</label>
					{draft.distance && draft.time && (
						<span className="meta">
							Pace {pace(draft.time, draft.distance)} /{distance}
						</span>
					)}
				</div>
			) : (
				<>
					<datalist id="exercises">
						{options.map((name) => (
							<option key={name} value={name} />
						))}
					</datalist>
					{groups.map((exercise, i) => (
						<ExerciseInput
							key={i}
							exercise={exercise}
							unit={weights}
							history={past}
							change={(next) =>
								setGroups(groups.map((g, j) => (j === i ? next : g)))
							}
							remove={
								groups.length > 1
									? () => setGroups(groups.filter((_, j) => j !== i))
									: undefined
							}
						/>
					))}
					<button
						type="button"
						className="add-exercise"
						onClick={() => setGroups([...groups, emptyExercise()])}
					>
						<Plus />
						Add exercise
					</button>
				</>
			)}
			<input
				type="url"
				aria-label="Strava activity URL"
				placeholder="Strava activity URL (optional)"
				pattern="https://www[.]strava[.]com/activities/[0-9]+.*"
				title="https://www.strava.com/activities/…"
				value={draft.link ?? ''}
				onChange={(e) => patch({ link: e.target.value })}
			/>
		</Editor>
	);
}
