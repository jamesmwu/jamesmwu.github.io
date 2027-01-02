import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Plus, Timer, Trash2, X } from 'lucide-react';
import { dateLabel, pace, volume, type Session } from './model';
import {
	addRow,
	blankExercise,
	completedSets,
	duration,
	openWorkout,
	previousLifts,
	toSession,
	type Exercise,
	type SetRow,
	type Workout,
} from './training';
import type { Active } from './useActive';
import { Editor } from './Shared';
import './live.css';

type Props = {
	session: Session;
	busy: boolean;
	error: string;
	close: () => void;
	persist: (s: Session, remove?: boolean) => void;
};

function Time({ since }: { since: number }) {
	const [now, setNow] = useState(Date.now);
	useEffect(() => {
		const id = setInterval(() => setNow(Date.now()), 1000);
		return () => clearInterval(id);
	}, []);
	return <time>{duration(Math.max(0, Math.floor((now - since) / 1000)))}</time>;
}

function ExerciseCard({
	group,
	live,
	change,
	remove,
	history,
	unit,
	index,
}: {
	group: Exercise;
	live: boolean;
	change: (g: Exercise) => void;
	remove?: () => void;
	history: Session[];
	unit: string;
	index: number;
}) {
	const { name, sets } = group;
	const last = previousLifts(name, history);
	const ref = useRef<HTMLElement>(null);
	function update(i: number, patch: Partial<SetRow>) {
		change({
			name,
			sets: sets.map((s, j) => (i === j ? { ...s, ...patch } : s)),
		});
	}
	function toggle(row: SetRow, i: number) {
		if (!row.loggedAt) {
			const fields = ref.current!.querySelectorAll<HTMLInputElement>(
				'.exercise-name input,[data-row="' + i + '"] input',
			);
			for (const field of fields) {
				if (!field.reportValidity()) return;
			}
		}
		update(i, { loggedAt: row.loggedAt ? null : Date.now() });
	}
	return (
		<section className="exercise" ref={ref}>
			<div className="exercise-name">
				<input
					aria-label={'Exercise ' + (index + 1)}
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
						className="icon-btn"
						aria-label="Remove exercise"
						onClick={() => {
							if (
								!sets.some((s) => s.loggedAt) ||
								confirm('Remove this exercise and its logged sets?')
							)
								remove();
						}}
					>
						<Trash2 />
					</button>
				)}
			</div>
			{last && (
				<p className="previous">
					On{' '}
					{dateLabel(last.date, {
						month: 'short',
						day: 'numeric',
						year: 'numeric',
					})}{' '}
					you did{' '}
					{last.sets
						.map(
							(l) =>
								l.sets +
								(l.sets === '1' ? ' set of ' : ' sets of ') +
								l.reps +
								(l.reps === '1' ? ' rep' : ' reps') +
								(l.weight ? ' at ' + l.weight + ' ' + last.unit : ''),
						)
						.join(', ')}
				</p>
			)}
			<div className="set-row labels">
				<span>Set</span>
				<span>Weight ({unit})</span>
				<span>Reps</span>
				{live && <span>Log</span>}
			</div>
			{sets.map((row, i) => (
				<div
					data-row={i}
					className={'set-row' + (row.loggedAt ? ' logged' : '')}
					key={i}
				>
					<span>{i + 1}</span>
					<input
						type="number"
						aria-label={'Set ' + (i + 1) + ' weight'}
						inputMode="decimal"
						min="0"
						step="any"
						placeholder="—"
						readOnly={!!row.loggedAt}
						value={row.weight}
						onFocus={(e) => e.target.select()}
						onChange={(e) => update(i, { weight: e.target.value })}
					/>
					<input
						type="number"
						aria-label={'Set ' + (i + 1) + ' reps'}
						inputMode="numeric"
						min="1"
						required
						readOnly={!!row.loggedAt}
						value={row.reps}
						onFocus={(e) => e.target.select()}
						onChange={(e) => update(i, { reps: e.target.value })}
						onKeyDown={(e) => {
							if (live && e.key === 'Enter') {
								e.preventDefault();
								toggle(row, i);
							}
						}}
					/>
					{live && (
						<button
							type="button"
							className="check-set"
							aria-label={(row.loggedAt ? 'Unlock' : 'Log') + ' set ' + (i + 1)}
							aria-pressed={!!row.loggedAt}
							onClick={() => toggle(row, i)}
						>
							<Check />
						</button>
					)}
					{sets.length > 1 && !row.loggedAt && (
						<button
							type="button"
							className="icon-btn"
							aria-label={'Remove set ' + (i + 1)}
							onClick={() =>
								change({ name, sets: sets.filter((_, j) => j !== i) })
							}
						>
							<X />
						</button>
					)}
				</div>
			))}
			<button
				type="button"
				className="add-set"
				onClick={() => {
					change({ name, sets: [...sets, addRow(sets.at(-1))] });
					requestAnimationFrame(() =>
						ref.current
							?.querySelector('.add-set')
							?.scrollIntoView({ block: 'nearest' }),
					);
				}}
			>
				<Plus />
				Add set
			</button>
		</section>
	);
}

function LinkField({
	session,
	update,
}: {
	session: Session;
	update: (s: Session) => void;
}) {
	return (
		<label>
			Strava activity (optional)
			<input
				type="url"
				placeholder="https://www.strava.com/activities/…"
				pattern="https://www[.]strava[.]com/activities/[0-9]+.*"
				value={session.link ?? ''}
				onChange={(e) => update({ ...session, link: e.target.value })}
			/>
		</label>
	);
}

export function RunEditor({
	session,
	editing,
	persist,
	busy,
	error,
	close,
}: Props & { editing: boolean }) {
	const [run, setRun] = useState(session);
	return (
		<Editor
			page
			title={editing ? 'Edit run' : 'Log run'}
			submit="Save run"
			onSave={() => persist({ ...run, title: run.title.trim() || 'Run' })}
			onDelete={editing ? () => persist(session, true) : undefined}
			onClose={close}
			busy={busy}
			error={error}
		>
			<div className="run-layout">
				<div className="fields">
					<label>
						Run name (optional)
						<input
							value={run.title}
							onChange={(e) => setRun({ ...run, title: e.target.value })}
						/>
					</label>
					<label>
						Date
						<input
							type="date"
							required
							value={run.date}
							onChange={(e) => setRun({ ...run, date: e.target.value })}
						/>
					</label>
					<LinkField session={run} update={setRun} />
				</div>
				<div className="fields run-figures">
					<div className="session-info">
						<label>
							Distance
							<input
								required
								type="number"
								min="0.001"
								step="any"
								inputMode="decimal"
								value={run.distance ?? ''}
								onChange={(e) => setRun({ ...run, distance: e.target.value })}
							/>
						</label>
						<label>
							Unit
							<select
								value={run.unit}
								onChange={(e) => setRun({ ...run, unit: e.target.value })}
							>
								<option>mi</option>
								<option>km</option>
							</select>
						</label>
					</div>
					<label>
						Duration
						<input
							required
							placeholder="mm:ss or h:mm:ss"
							pattern="(?![0:]+$)(?:[0-9]+:[0-5][0-9]|[0-9]+:[0-5][0-9]:[0-5][0-9])"
							value={run.time ?? ''}
							onChange={(e) => setRun({ ...run, time: e.target.value })}
						/>
					</label>
					<p>
						Average pace{' '}
						<strong>
							{pace(run.time, run.distance)} /{run.unit}
						</strong>
					</p>
				</div>
			</div>
		</Editor>
	);
}

export default function SessionEditor({
	session,
	history,
	persist,
	active,
	busy,
	error,
	close,
}: Props & { history: Session[]; active?: Active }) {
	const [editing, setEditing] = useState(() => openWorkout(session));
	const [confirming, setConfirming] = useState<'finish' | 'discard' | ''>('');
	const [notice, setNotice] = useState('');
	const live = !!active;
	const draft = active?.draft ?? editing;
	const { session: s, groups } = draft;
	const form = useRef<HTMLFormElement>(null);
	const completed = completedSets(draft);
	const since = Math.max(0, ...completed.map((r) => r.loggedAt!));
	const remaining =
		groups.reduce((n, g) => n + g.sets.length, 0) - completed.length;
	const total = volume(toSession(draft, live).lifts);
	const past = history.filter(
		(other) =>
			!other.run &&
			other.id !== s.id &&
			(other.date < s.date ||
				(other.date === s.date && other.created < s.created)),
	);
	const options = Array.from(
		new Set(past.flatMap((item) => item.lifts?.map((l) => l.name) || [])),
	);
	function update(change: Partial<Workout>) {
		setNotice('');
		setConfirming('');
		const next = { ...draft, ...change };
		if (active) active.update(next);
		else setEditing(next);
	}
	function submit() {
		if (live && !completed.length) {
			setNotice('Tap the check beside a set to log it first.');
			return;
		}
		for (const input of form.current!.querySelectorAll<HTMLInputElement>(
			'input',
		)) {
			if (live && input.closest('.set-row')) continue;
			if (
				live &&
				input.closest('.exercise') &&
				!input.closest('.exercise')!.querySelector('.logged')
			)
				continue;
			if (!input.checkValidity()) {
				const details = input.closest('details');
				if (details) details.open = true;
				input.reportValidity();
				return;
			}
		}
		if (live && confirming !== 'finish') {
			setConfirming('finish');
			return;
		}
		persist(toSession(draft, live));
	}
	return (
		<form
			ref={form}
			className={'session-page' + (live ? ' live' : '')}
			onSubmit={(e) => e.preventDefault()}
		>
			<fieldset disabled={busy}>
				<div className="live-layout">
					<aside>
						<h1>{live ? 'Workout' : 'Edit workout'}</h1>
						{live && (
							<div className="live-time">
								<i />
								<Time since={s.created} />
								<span>
									{active.durable
										? 'Saved on this device'
										: 'Device storage unavailable'}
								</span>
							</div>
						)}
						<details className="workout-settings" open={!live}>
							<summary>
								{s.title || (s.date ? dateLabel(s.date) : 'Choose date')} ·{' '}
								{s.unit}
								<ChevronDown />
							</summary>
							<div className="fields">
								<label>
									Workout name (optional)
									<input
										value={s.title}
										onChange={(e) =>
											update({ session: { ...s, title: e.target.value } })
										}
									/>
								</label>
								<div className="session-info">
									<label>
										Date
										<input
											type="date"
											required
											value={s.date}
											onChange={(e) =>
												update({ session: { ...s, date: e.target.value } })
											}
										/>
									</label>
									<label>
										Unit
										<select
											value={s.unit}
											onChange={(e) =>
												update({ session: { ...s, unit: e.target.value } })
											}
										>
											<option>lb</option>
											<option>kg</option>
										</select>
									</label>
								</div>
								<LinkField
									session={s}
									update={(session) => update({ session })}
								/>
							</div>
						</details>
						{live && (
							<p className="log-tip">
								Tap ✓ to log or unlock a set. Leave weight blank for bodyweight.
							</p>
						)}
					</aside>
					<div className="lift-cards">
						<datalist id="exercises">
							{options.map((name) => (
								<option key={name}>{name}</option>
							))}
						</datalist>
						{groups.map((group, i) => (
							<ExerciseCard
								key={i}
								index={i}
								group={group}
								history={past}
								unit={s.unit}
								live={live}
								change={(next) =>
									update({ groups: groups.map((g, j) => (i === j ? next : g)) })
								}
								remove={
									groups.length > 1
										? () => update({ groups: groups.filter((_, j) => i !== j) })
										: undefined
								}
							/>
						))}
						<button
							className="add-exercise"
							type="button"
							onClick={() => {
								update({ groups: [...groups, blankExercise()] });
								requestAnimationFrame(() =>
									form.current
										?.querySelectorAll<HTMLInputElement>('.exercise-name input')
										.item(groups.length)
										?.focus(),
								);
							}}
						>
							<Plus />
							Add exercise
						</button>
						<button
							type="button"
							className="discard"
							onClick={() => setConfirming('discard')}
						>
							<Trash2 />
							{live ? 'Discard workout' : 'Delete workout'}
						</button>
					</div>
				</div>
			</fieldset>
			<footer className="workout-actions">
				{(error || notice) && <p role="alert">{error || notice}</p>}
				{confirming ? (
					<div className="spread">
						<p>
							{confirming === 'discard'
								? live
									? 'Discard this workout and its logged sets?'
									: 'Delete this workout?'
								: 'Save ' +
									completed.length +
									' logged ' +
									(completed.length === 1 ? 'set' : 'sets') +
									'?' +
									(remaining ? ' Unchecked sets will be left out.' : '')}
						</p>
						<button
							type="button"
							disabled={busy}
							onClick={() => setConfirming('')}
						>
							Back
						</button>
						<button
							type="button"
							disabled={busy}
							className={confirming === 'discard' ? 'danger' : 'primary'}
							onClick={() => {
								if (confirming === 'finish') submit();
								else if (active) {
									active.update();
									close();
								} else persist(session, true);
							}}
						>
							{busy
								? 'Saving…'
								: confirming === 'finish'
									? 'Save workout'
									: live
										? 'Discard'
										: 'Delete'}
						</button>
					</div>
				) : (
					<div className="spread">
						{live ? (
							<div className="live-stats">
								<strong>
									{completed.length} {completed.length === 1 ? 'set' : 'sets'}
								</strong>
								{!!since && (
									<span>
										<Timer />
										Rest <Time since={since} />
									</span>
								)}
								{!!total && (
									<span>
										{total.toLocaleString()} {s.unit}
									</span>
								)}
							</div>
						) : (
							<button type="button" onClick={close}>
								Cancel
							</button>
						)}
						<button
							type="button"
							className="primary"
							disabled={busy}
							onClick={submit}
						>
							{busy ? 'Saving…' : live ? 'Finish' : 'Save changes'}
						</button>
					</div>
				)}
			</footer>
		</form>
	);
}
