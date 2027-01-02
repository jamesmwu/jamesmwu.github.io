import { Daily } from './Daily';
import type { Active } from './useActive';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import {
	ArrowUpRight,
	ChevronDown,
	ChevronLeft,
	ChevronRight,
	Dumbbell,
	Footprints,
	Pencil,
	Repeat2,
} from 'lucide-react';
import {
	dateLabel,
	exercises,
	localDay,
	pace,
	setCount,
	volume,
	type Session,
} from './model';
import { useBook } from './useBook';
import { Status } from './Shared';
import SessionEditor, { RunEditor } from './SessionEditor';
import weights from './art/weights.svg';
import './workouts.css';

function Calendar({
	month,
	day,
	select,
	move,
	sessions,
}: {
	month: string;
	day: string;
	select: (day: string) => void;
	move: (month: string) => void;
	sessions: Session[];
}) {
	const [open, setOpen] = useState(!sessions.length);
	const start = new Date(month + '-01T12:00');
	const today = localDay();
	const offset = (start.getDay() + 6) % 7;
	const dateAt = (n: number) =>
		localDay(new Date(start.getFullYear(), start.getMonth(), n));
	const days = new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate();
	const runs = sessions.filter((s) => s.run);
	const km = runs.reduce(
		(sum, s) => sum + Number(s.distance) * (s.unit === 'mi' ? 1.609344 : 1),
		0,
	);
	const miles = runs[0]?.unit === 'mi';
	return (
		<aside className={open ? 'calendar' : 'calendar compact'}>
			<div className="spread">
				<button
					className="icon-btn"
					aria-label="Previous month"
					onClick={() => move(dateAt(0).slice(0, 7))}
				>
					<ChevronLeft />
				</button>
				<h2>{dateLabel(month + '-01', { month: 'long', year: 'numeric' })}</h2>
				<button
					className="calendar-toggle"
					aria-expanded={open}
					onClick={() => setOpen(!open)}
				>
					{dateLabel(month + '-01', { month: 'long', year: 'numeric' })}{' '}
					<ChevronDown />
				</button>
				<button
					className="icon-btn"
					aria-label="Next month"
					onClick={() => move(dateAt(days + 1).slice(0, 7))}
				>
					<ChevronRight />
				</button>
			</div>
			<div className="days">
				{'MTWTFSS'.split('').map((d, i) => (
					<span key={i}>{d}</span>
				))}
				{Array.from({ length: days }, (_, i) => {
					const date = dateAt(i + 1);
					const training = sessions.filter((s) => s.date === date);
					return (
						<button
							key={date}
							style={i === 0 ? { gridColumnStart: offset + 1 } : undefined}
							aria-current={date === today ? 'date' : undefined}
							aria-label={date + ', ' + training.length + ' workouts'}
							aria-pressed={date === day}
							onClick={() => select(day === date ? '' : date)}
						>
							{i + 1}
							<span>
								{training.some((s) => !s.run) && <i />}
								{training.some((s) => s.run) && <i className="running" />}
							</span>
						</button>
					);
				})}
			</div>
			<div className="legend">
				<span>
					<i />
					Strength
				</span>
				<span>
					<i className="running" />
					Run
				</span>
				<button
					onClick={() => {
						move(today.slice(0, 7));
						select(today);
					}}
				>
					Today
				</button>
			</div>
			{sessions.length > 0 && (
				<div className="month-totals">
					<span>
						<strong>{sessions.length}</strong>Sessions
					</span>
					<span>
						<strong>
							{sessions.reduce(
								(n, s) => n + (s.run ? 0 : setCount(s.lifts)),
								0,
							)}
						</strong>
						Sets
					</span>
					<span>
						<strong>{Number((km / (miles ? 1.609344 : 1)).toFixed(2))}</strong>
						{miles ? 'Mi' : 'Km'} run
					</span>
				</div>
			)}
		</aside>
	);
}

function SessionCard({
	item: s,
	edit,
	repeat,
}: {
	item: Session;
	edit: () => void;
	repeat?: () => void;
}) {
	const load = volume(s.lifts);
	return (
		<article className="session">
			<div className="session-head">
				<span className={s.run ? 'run-icon' : 'lift-icon'}>
					{s.run ? <Footprints /> : <Dumbbell />}
				</span>
				<div>
					<div className="meta">
						{dateLabel(s.date, {
							weekday: 'short',
							month: 'short',
							day: 'numeric',
						})}{' '}
						· {s.run ? 'Run' : 'Strength'}
					</div>
					<h3>{s.title}</h3>
				</div>
				<button
					className="icon-btn"
					aria-label={'Edit ' + s.title}
					onClick={edit}
				>
					<Pencil />
				</button>
			</div>
			{s.run ? (
				<div className="run-stats">
					<span>
						Distance
						<strong>
							{s.distance} {s.unit}
						</strong>
					</span>
					<span>
						Time<strong>{s.time}</strong>
					</span>
					<span>
						Pace
						<strong>
							{pace(s.time, s.distance)} /{s.unit}
						</strong>
					</span>
				</div>
			) : (
				<div className="lift-summary">
					{exercises(s.lifts).map((exercise, i) => (
						<div key={i}>
							<strong>{exercise.name}</strong>
							<span>
								{exercise.sets.map((l, j) => (
									<span key={j}>
										{l.sets} × {l.reps}
										{l.weight && ' @ ' + l.weight + ' ' + s.unit}
									</span>
								))}
							</span>
						</div>
					))}
				</div>
			)}
			<div className="session-foot">
				{!s.run && (
					<span>
						{setCount(s.lifts)} {setCount(s.lifts) === 1 ? 'set' : 'sets'}
						{load > 0 &&
							' · ' + load.toLocaleString() + ' ' + s.unit + ' lifted'}
					</span>
				)}
				{s.link?.startsWith('https://www.strava.com/activities/') && (
					<a href={s.link} target="_blank" rel="noreferrer">
						Strava
						<ArrowUpRight />
					</a>
				)}
				{!s.run && repeat && (
					<button onClick={repeat}>
						<Repeat2 />
						Repeat
					</button>
				)}
			</div>
		</article>
	);
}

export default function Workouts({
	uid,
	path,
	active,
}: {
	uid: string;
	path: string[];
	active: Active;
}) {
	const { items, create, save, loading, busy, error, clearError } =
		useBook<Session>(uid, 'workouts');
	const [day, select] = useState('');
	const today = localDay();
	const [month, setMonth] = useState(today.slice(0, 7));
	const selected = day || (today.startsWith(month) ? today : month + '-01');
	const [view, params] = (path[0] || '').split('?');
	const sorted = [...items].sort((a, b) => b.date.localeCompare(a.date));
	const current = sorted.filter((s) => s.date.startsWith(month));
	const shown = day ? current.filter((s) => s.date === day) : current;
	function move(m: string) {
		setMonth(m);
		select('');
	}
	function close() {
		clearError();
		location.replace('#fitness');
	}
	async function persist(item: Session, remove = false) {
		if (await save(item, remove)) {
			if (view === 'live') active.update();
			if (!remove) {
				setMonth(item.date.slice(0, 7));
				select(day ? item.date : '');
			}
			close();
		}
	}
	const props = { busy, error, close, persist };
	if (view === 'live' && active.draft)
		return (
			<SessionEditor
				{...props}
				session={active.draft.session}
				history={sorted}
				active={active}
			/>
		);
	if (view === 'meal' || view === 'weight')
		return (
			<Daily
				uid={uid}
				day={selected}
				view={view}
				params={params}
				onSaved={(date) => {
					setMonth(date.slice(0, 7));
					select(date);
					close();
				}}
			/>
		);
	if (loading) return <Status error={error} />;
	if (view === 'run')
		return (
			<RunEditor
				{...props}
				editing={false}
				session={{
					...create(),
					date: selected,
					run: true,
					unit: sorted.find((s) => s.run)?.unit || 'mi',
				}}
			/>
		);
	if (view === 'edit') {
		const session = items.find((s) => s.id === path[1]);
		if (session)
			return session.run ? (
				<RunEditor {...props} session={session} editing />
			) : (
				<SessionEditor {...props} session={session} history={sorted} />
			);
	}
	return (
		<>
			<div className="page-head fitness-head">
				<h1>Fitness</h1>
				<a href="#fitness/run">
					<Footprints />
					Log run
				</a>
				<button
					className="primary"
					onClick={() =>
						active.start(undefined, selected, sorted.find((s) => !s.run)?.unit)
					}
				>
					{!active.draft && <Plus />}
					{active.draft ? 'Resume workout' : 'Start workout'}
				</button>
			</div>
			<Daily uid={uid} day={selected} onSaved={() => {}} />
			<div className="training">
				<Calendar
					month={month}
					day={day}
					move={move}
					select={select}
					sessions={current}
				/>
				<section>
					<div className="spread journal-head">
						<h2>
							{day
								? dateLabel(day, {
										weekday: 'long',
										month: 'short',
										day: 'numeric',
									})
								: 'Sessions'}
						</h2>
						{day && <button onClick={() => select('')}>Show month</button>}
					</div>
					{error && <p role="alert">{error}</p>}
					{shown.length === 0 && (
						<div className="rest">
							<img src={weights} alt="" />
							<h3>
								{day
									? 'No sessions on this day'
									: items.length
										? 'No sessions this month'
										: 'Your first session'}
							</h3>
							<p>
								{day
									? 'Use “Start workout” to add a session for this date.'
									: items.length
										? 'Pick a day to add a workout.'
										: 'Log your sets and reps or a run. Your training days will appear on the calendar.'}
							</p>
						</div>
					)}
					{shown.map((s) => (
						<SessionCard
							key={s.id}
							item={s}
							edit={() => {
								location.hash = 'fitness/edit/' + s.id;
							}}
							repeat={active.draft ? undefined : () => active.start(s)}
						/>
					))}
				</section>
			</div>
		</>
	);
}
