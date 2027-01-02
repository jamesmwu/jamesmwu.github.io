import { useEffect, useState, useRef } from 'react';
import { getApp } from 'firebase/app';
import {
	getFirestore,
	collection,
	doc,
	setDoc,
	deleteDoc,
	onSnapshot,
} from 'firebase/firestore';
import { SiteChrome } from '@/components/public/SiteChrome';
import './personal.css';

const titles = { recipes: 'Recipes', workouts: 'Workouts', goals: 'Goals' };
type Page = keyof typeof titles;
type Lift = { name: string; weight: string; reps: string; sets: string };
type Entry = {
	id: string;
	title: string;
	created: number;
	done?: boolean;
	ingredients?: string;
	steps?: string;
	date?: string;
	run?: boolean;
	distance?: string;
	time?: string;
	unit?: string;
	lifts?: Lift[];
	link?: string;
};
const blank = (): Lift => ({ name: '', weight: '', reps: '', sets: '' });
function today() {
	const d = new Date();
	return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
		.toISOString()
		.slice(0, 10);
}

export default function Personal({ uid, page }: { uid: string; page: Page }) {
	// Keep the existing protected Firestore namespace, separate from legacy documents.
	const [ref] = useState(() =>
		collection(getFirestore(getApp()), 'worlds', uid, page),
	);
	const [items, setItems] = useState<Entry[]>();
	const [error, setError] = useState('');
	const [busy, setBusy] = useState(false);
	const [draft, setDraft] = useState<Entry>();
	const [goal, setGoal] = useState('');
	const dialog = useRef<HTMLDialogElement>(null);
	const recipe = page === 'recipes',
		goals = page === 'goals';
	useEffect(
		() =>
			onSnapshot(
				ref,
				(s) => {
					const rows = s.docs.map((d) => ({ ...d.data(), id: d.id }) as Entry);
					setItems(
						rows.sort((a, b) =>
							recipe
								? a.title.localeCompare(b.title)
								: goals
									? Number(!!a.done) - Number(!!b.done) || b.created - a.created
									: (b.date || '').localeCompare(a.date || '') ||
										b.created - a.created,
						),
					);
				},
				() => setError('Could not load your entries. Refresh to retry.'),
			),
		[ref, recipe, goals],
	);

	function edit(item: Entry) {
		setError('');
		setDraft(item);
		dialog.current?.showModal();
	}
	function create(title = ''): Entry {
		return { id: doc(ref).id, title, created: Date.now() };
	}
	async function save(item: Entry, remove = false) {
		if (busy) return;
		setBusy(true);
		setError('');
		try {
			const target = doc(ref, item.id);
			if (remove) await deleteDoc(target);
			else await setDoc(target, { ...item, title: item.title.trim() });
			if (dialog.current?.open) dialog.current.close();
			else if (goals && !items?.some((i) => i.id === item.id)) setGoal('');
		} catch {
			setError('Could not save changes. Please try again.');
		} finally {
			setBusy(false);
		}
	}
	function patch(change: Partial<Entry>) {
		setDraft((old) => old && { ...old, ...change });
	}
	const lifts = draft?.lifts ?? [];
	const noun = recipe ? 'recipe' : goals ? 'goal' : 'workout';
	const alert = error && <p role="alert">{error}</p>;
	return (
		<main className="personal">
			<header>
				<a href="#home">← James Wu</a>
				<SiteChrome />
			</header>
			<nav>
				{Object.entries(titles).map(([key, title]) => (
					<a
						key={key}
						href={'#' + key}
						aria-current={page === key ? 'page' : undefined}
					>
						{title}
					</a>
				))}
			</nav>
			<section className="heading">
				<h1>{titles[page]}</h1>
				{!goals && (
					<button
						className="primary"
						disabled={!items}
						onClick={() =>
							edit(
								recipe
									? create()
									: {
											...create(),
											date: today(),
											run: false,
											unit: 'lb',
											lifts: [blank()],
										},
							)
						}
					>
						+ {recipe ? 'Add recipe' : 'Log workout'}
					</button>
				)}
			</section>
			{goals && (
				<form
					className="inline"
					onSubmit={(e) => {
						e.preventDefault();
						if (goal.trim()) void save({ ...create(goal), done: false });
					}}
				>
					<input
						aria-label="New goal"
						placeholder="Add a goal"
						value={goal}
						disabled={busy || !items}
						onChange={(e) => setGoal(e.target.value)}
					/>
					<button className="primary" disabled={!goal.trim() || busy}>
						Add
					</button>
				</form>
			)}
			{!draft && alert}
			{!items && !error && <p>Loading…</p>}
			{items?.length === 0 && <p className="empty">No {page} yet.</p>}
			{items?.map((item) =>
				goals ? (
					<div className="goal" key={item.id}>
						<input
							type="checkbox"
							aria-label={item.title}
							checked={!!item.done}
							disabled={busy}
							onChange={() => save({ ...item, done: !item.done })}
						/>
						<button disabled={busy} onClick={() => edit(item)}>
							{item.title}
						</button>
					</div>
				) : (
					<details key={item.id}>
						<summary>
							<span>
								{item.date && (
									<small>
										{new Date(item.date + 'T12:00').toLocaleDateString(
											undefined,
											{ month: 'short', day: 'numeric', year: 'numeric' },
										)}
									</small>
								)}
								{item.title}
							</span>
						</summary>
						{recipe ? (
							<>
								{item.ingredients && (
									<>
										<h2>Ingredients</h2>
										<p>{item.ingredients}</p>
									</>
								)}
								{item.steps && (
									<>
										<h2>Directions</h2>
										<p>{item.steps}</p>
									</>
								)}
							</>
						) : (
							<>
								{item.run ? (
									<p>
										{item.distance} {item.unit} · {item.time}
									</p>
								) : (
									item.lifts?.map((l, i) => (
										<p key={i}>
											{l.name} · {l.sets} × {l.reps}
											{l.weight && ' · ' + l.weight + ' ' + item.unit}
										</p>
									))
								)}
								{item.link?.startsWith(
									'https://www.strava.com/activities/',
								) && (
									<a href={item.link} target="_blank" rel="noreferrer">
										View on Strava ↗
									</a>
								)}
							</>
						)}
						<footer>
							<button onClick={() => edit(item)}>Edit {noun}</button>
						</footer>
					</details>
				),
			)}
			<dialog
				ref={dialog}
				aria-labelledby="editor"
				onCancel={(e) => {
					if (busy) e.preventDefault();
				}}
				onClose={() => {
					setDraft(undefined);
					setError('');
				}}
			>
				{draft && (
					<form
						onSubmit={(e) => {
							e.preventDefault();
							const title =
								draft.title.trim() ||
								(draft.run
									? 'Run'
									: lifts.map((l) => l.name.trim()).join(', '));
							void save({ ...draft, title });
						}}
					>
						<h1 id="editor">
							{items?.some((i) => i.id === draft.id) ? 'Edit' : 'New'} {noun}
						</h1>
						<fieldset disabled={busy}>
							{page === 'workouts' && (
								<>
									<div className="switch">
										{['Strength', 'Run'].map((label, i) => (
											<button
												key={label}
												type="button"
												aria-pressed={draft.run === !!i}
												onClick={() => {
													if (draft.run !== !!i)
														patch({ run: !!i, unit: i ? 'mi' : 'lb' });
												}}
											>
												{label}
											</button>
										))}
									</div>
									<label>
										Date
										<input
											type="date"
											required
											value={draft.date}
											onChange={(e) => patch({ date: e.target.value })}
										/>
									</label>
								</>
							)}
							<label>
								{goals ? 'Goal' : recipe ? 'Recipe name' : 'Name (optional)'}
								<input
									autoFocus
									required={page !== 'workouts'}
									pattern=".*\S.*"
									value={draft.title}
									onChange={(e) => patch({ title: e.target.value })}
								/>
							</label>
							{recipe && (
								<>
									<label>
										Ingredients
										<textarea
											rows={4}
											value={draft.ingredients ?? ''}
											onChange={(e) => patch({ ingredients: e.target.value })}
										/>
									</label>
									<label>
										Directions
										<textarea
											rows={6}
											value={draft.steps ?? ''}
											onChange={(e) => patch({ steps: e.target.value })}
										/>
									</label>
								</>
							)}
							{page === 'workouts' && (
								<>
									<label>
										Units
										<select
											value={draft.unit}
											onChange={(e) => patch({ unit: e.target.value })}
										>
											{(draft.run ? ['mi', 'km'] : ['lb', 'kg']).map((u) => (
												<option key={u}>{u}</option>
											))}
										</select>
									</label>
									{draft.run ? (
										<div className="inline">
											<label>
												Distance
												<input
													required
													type="number"
													min="0.001"
													step="any"
													value={draft.distance ?? ''}
													onChange={(e) => patch({ distance: e.target.value })}
												/>
											</label>
											<label>
												Duration
												<input
													required
													placeholder="mm:ss"
													pattern="([0-9]+:)?[0-9]+:[0-5][0-9]"
													title="Use mm:ss or h:mm:ss"
													value={draft.time ?? ''}
													onChange={(e) => patch({ time: e.target.value })}
												/>
											</label>
										</div>
									) : (
										<>
											{lifts.map((lift, i) => (
												<div className="lift" key={i}>
													{(['name', 'sets', 'reps', 'weight'] as const).map(
														(k) => (
															<label key={k}>
																{k === 'name'
																	? 'Exercise'
																	: k === 'weight'
																		? 'Weight (' + draft.unit + ')'
																		: k}
																<input
																	type={k === 'name' ? 'text' : 'number'}
																	pattern=".*\S.*"
																	min={k === 'weight' ? 0 : 1}
																	step={k === 'weight' ? 'any' : 1}
																	required={k !== 'weight'}
																	value={lift[k]}
																	onChange={(e) =>
																		patch({
																			lifts: lifts.map((l, j) =>
																				i === j
																					? { ...l, [k]: e.target.value }
																					: l,
																			),
																		})
																	}
																/>
															</label>
														),
													)}
													{lifts.length > 1 && (
														<button
															type="button"
															aria-label="Remove exercise"
															onClick={() =>
																patch({
																	lifts: lifts.filter((_, j) => i !== j),
																})
															}
														>
															×
														</button>
													)}
												</div>
											))}
											<button
												type="button"
												onClick={() => patch({ lifts: [...lifts, blank()] })}
											>
												+ Add exercise
											</button>
										</>
									)}
									<label>
										Strava activity URL (optional)
										<input
											type="url"
											pattern="https://www.strava.com/activities/[0-9]+.*"
											title="https://www.strava.com/activities/…"
											value={draft.link ?? ''}
											onChange={(e) => patch({ link: e.target.value })}
										/>
									</label>
								</>
							)}
							{alert}
							<footer>
								{items?.some((i) => i.id === draft.id) && (
									<button
										className="delete"
										type="button"
										onClick={() => {
											if (confirm('Delete this ' + noun + '?'))
												void save(draft, true);
										}}
									>
										Delete
									</button>
								)}
								<button type="button" onClick={() => dialog.current?.close()}>
									Cancel
								</button>
								<button className="primary">{busy ? 'Saving…' : 'Save'}</button>
							</footer>
						</fieldset>
					</form>
				)}
			</dialog>
		</main>
	);
}
