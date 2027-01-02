import { useBook } from './useBook';
import { useState } from 'react';
import {
	CalendarDays,
	Check,
	Flag,
	Goal as Target,
	Pencil,
	Plus,
	RotateCcw,
} from 'lucide-react';
import { dateLabel, localDay, progressOf, type Goal } from './model';
import { Heading, Editor, Status } from './Shared';
import summit from './art/summit.svg';
import './goals.css';

function Ring({ goal }: { goal: Goal }) {
	const fraction = goal.done ? 1 : (goal.progress || 0) / (goal.target || 1);
	return (
		<div className="progress-dial">
			<svg viewBox="0 0 64 64" aria-hidden="true">
				<circle cx="32" cy="32" r="28" />
				<circle
					cx="32"
					cy="32"
					r="28"
					pathLength="100"
					strokeDasharray={fraction * 100 + ' 100'}
				/>
			</svg>
			{goal.done ? (
				<Check />
			) : goal.target ? (
				<strong>{Math.min(99, Math.round(fraction * 100))}%</strong>
			) : (
				<Flag />
			)}
		</div>
	);
}

function When({ goal }: { goal: Goal }) {
	if (goal.done)
		return (
			<span>
				Achieved
				{goal.finished
					? ' ' +
						dateLabel(goal.finished, {
							year: 'numeric',
							month: 'short',
							day: 'numeric',
						})
					: ''}
			</span>
		);
	if (!goal.due) return null;
	const today = localDay();
	const due = dateLabel(goal.due, {
		month: 'short',
		day: 'numeric',
		...(goal.due.slice(0, 4) !== today.slice(0, 4) && { year: 'numeric' }),
	});
	return (
		<span className={goal.due < today ? 'late' : ''}>
			<CalendarDays />
			{goal.due === today
				? 'Due today'
				: goal.due < today
					? 'Overdue · ' + due
					: 'By ' + due}
		</span>
	);
}

export default function Goals({ uid }: { uid: string }) {
	const { items, loading, error, busy, save, clearError, create } =
		useBook<Goal>(uid, 'goals');
	const [draft, setDraft] = useState<Goal>();
	const [completed, setCompleted] = useState(false);
	const [measured, setMeasured] = useState(false);
	const [updating, setUpdating] = useState(false);
	if (loading) return <Status error={error} />;
	const achieved = items.filter((i) => i.done);
	const active = items
		.filter((i) => !i.done)
		.sort((a, b) => (a.due || 'z').localeCompare(b.due || 'z'));
	const shown = completed
		? achieved.sort((a, b) =>
				(b.finished || '').localeCompare(a.finished || ''),
			)
		: active;
	const existing = items.some((item) => item.id === draft?.id);
	function open(goal: Goal, update = false) {
		clearError();
		setMeasured(!!goal.target);
		setUpdating(update);
		setDraft(goal);
	}
	function close() {
		setDraft(undefined);
		clearError();
	}
	function patch(change: Partial<Goal>) {
		setDraft((old) => old && { ...old, ...change });
	}
	async function persist(remove = false) {
		if (!draft) return;
		const goal = measured
			? progressOf(draft, draft.progress || 0)
			: { ...draft, target: 0, progress: 0, unit: '' };
		if (await save(goal, remove)) {
			if (!remove) setCompleted(!!goal.done);
			close();
		}
	}
	async function record(item: Goal, value: number) {
		const changed = progressOf(item, value);
		if ((await save(changed)) && changed.done !== item.done)
			setCompleted(!!changed.done);
	}
	return (
		<>
			<Heading
				title="Goals"
				action="New goal"
				add={() => open({ ...create(), done: false })}
				art={items.length ? undefined : summit}
			>
				{!items.length && (
					<p>
						Set a target and record your progress, or mark a goal complete when
						you get there.
					</p>
				)}
			</Heading>
			{!!items.length && (
				<>
					<div className="filters">
						<button
							aria-pressed={!completed}
							onClick={() => setCompleted(false)}
						>
							In progress <span>{active.length}</span>
						</button>
						<button aria-pressed={completed} onClick={() => setCompleted(true)}>
							Achieved <span>{achieved.length}</span>
						</button>
					</div>
					<div className="goal-grid">
						{shown.map((g) => (
							<article key={g.id} className={g.done ? 'achieved' : ''}>
								<Ring goal={g} />
								<div className="goal-copy">
									<h2>{g.title}</h2>
									<div className="meta">
										{!!g.target && (
											<span>
												<strong>
													{g.progress || 0} / {g.target}
												</strong>{' '}
												{g.unit}
											</span>
										)}
										<When goal={g} />
									</div>
								</div>
								<button
									className="icon-btn goal-edit"
									aria-label={'Edit ' + g.title}
									disabled={busy}
									onClick={() => open(g)}
								>
									<Pencil />
								</button>
								<div className="goal-actions">
									{g.done ? (
										<button
											onClick={() =>
												g.target
													? open({ ...g, progress: 0 }, true)
													: record(g, 0)
											}
											disabled={busy}
										>
											<RotateCcw />
											Reopen
										</button>
									) : g.target ? (
										<>
											<button onClick={() => open(g, true)} disabled={busy}>
												Update progress
											</button>
											<button
												disabled={busy}
												className="increment"
												aria-label={'Add one to ' + g.title}
												onClick={() => record(g, (g.progress || 0) + 1)}
											>
												<Plus />1
											</button>
										</>
									) : (
										<button disabled={busy} onClick={() => record(g, 1)}>
											<Check />
											Mark achieved
										</button>
									)}
								</div>
							</article>
						))}
					</div>
					{!shown.length && (
						<p className="status">
							{completed
								? 'Completed goals will appear here.'
								: 'No goals in progress.'}
						</p>
					)}
				</>
			)}
			{error && !draft && <p role="alert">{error}</p>}
			{draft && (
				<Editor
					title={updating ? draft.title : existing ? 'Edit goal' : 'New goal'}
					busy={busy}
					error={error}
					onClose={close}
					onSave={() => persist()}
					onDelete={existing && !updating ? () => persist(true) : undefined}
					submit={updating ? 'Save progress' : 'Save goal'}
				>
					{!updating && (
						<>
							<label>
								Goal
								<input
									required
									autoFocus
									pattern=".*\S.*"
									value={draft.title}
									onChange={(e) => patch({ title: e.target.value })}
								/>
							</label>
							<div className="toggle">
								<button
									type="button"
									aria-pressed={!measured}
									onClick={() => setMeasured(false)}
								>
									<Flag />
									One-time
								</button>
								<button
									type="button"
									aria-pressed={measured}
									onClick={() => setMeasured(true)}
								>
									<Target />
									Numeric target
								</button>
							</div>
							{measured && (
								<div className="pair">
									<label>
										Target
										<input
											type="number"
											min="0.001"
											step="any"
											inputMode="decimal"
											required
											value={draft.target || ''}
											onChange={(e) =>
												patch({ target: Number(e.target.value) })
											}
										/>
									</label>
									<label>
										Unit
										<input
											placeholder="e.g. miles"
											value={draft.unit || ''}
											onChange={(e) => patch({ unit: e.target.value })}
										/>
									</label>
								</div>
							)}
						</>
					)}
					{measured && (
						<label>
							Current progress
							<div className="amount">
								<input
									type="number"
									autoFocus={updating}
									step="any"
									min="0"
									inputMode="decimal"
									onFocus={(e) => e.target.select()}
									required={updating}
									max={updating && draft.done ? draft.target : undefined}
									value={draft.progress ?? ''}
									placeholder="0"
									onChange={(e) =>
										patch({
											progress:
												e.target.value === ''
													? undefined
													: Number(e.target.value),
										})
									}
								/>
								{!!draft.target && (
									<span>
										of {draft.target} {draft.unit}
									</span>
								)}
							</div>
						</label>
					)}
					{!updating && (
						<label>
							Target date (optional)
							<input
								type="date"
								value={draft.due ?? ''}
								onChange={(e) => patch({ due: e.target.value })}
							/>
						</label>
					)}
				</Editor>
			)}
		</>
	);
}
