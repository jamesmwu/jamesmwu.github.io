import { useState } from 'react';
import {
	Camera,
	ChevronDown,
	Copy,
	ExternalLink,
	Plus,
	Scale,
	Utensils,
} from 'lucide-react';
import { dateLabel, localDay } from './model';
import { useBook } from './useBook';
import {
	calories,
	pastedMeal,
	readMeal,
	readDate,
	readWeight,
	weightSeries,
	type DailyEntry,
} from './dailyModel';
import { Editor, Status } from './Shared';
import './daily.css';

function PhotoEstimate({
	day,
	apply,
}: {
	day: string;
	apply: (meal: { title: string; value: string }) => void;
}) {
	const [photo, setPhoto] = useState<File>();
	const [message, setMessage] = useState('');
	const prompt =
		'Wait for my meal photo. When I attach it, estimate the total food calories in the pictured portion. Mention uncertainty briefly. Then return one plain line in exactly this format (replace NAME with a short meal name and NUMBER with estimated whole kcal): NAME | NUMBER. Also return a clickable Markdown link titled Review meal using this URL, replacing NUMBER and NAME and URL-encoding the name: ' +
		location.origin +
		'/#fitness/meal?date=' +
		day +
		'&kcal=NUMBER&name=NAME';
	async function share() {
		if (!photo) return;
		try {
			await navigator.share({ files: [photo], text: prompt });
			setMessage(
				'If the destination app only received the image, paste the prompt there too.',
			);
		} catch (error) {
			if (!(error instanceof DOMException && error.name === 'AbortError'))
				setMessage('Attach the photo directly in your chat app instead.');
		}
	}
	async function copy() {
		try {
			await navigator.clipboard.writeText(prompt);
			setMessage('Prompt copied. Paste it with a photo in your chat app.');
		} catch {
			setMessage('Select and copy the prompt below.');
		}
	}
	return (
		<details className="transfer">
			<summary>
				<Camera />
				Estimate from a photo
				<ChevronDown />
			</summary>
			<p>
				Open the prompt in ChatGPT and attach a photo there. Include portion
				sizes if you know them. For Muse or another chat app, copy the prompt
				instead.
			</p>
			{typeof navigator.canShare === 'function' && (
				<div className="photo-share">
					<label>
						{photo ? 'Change photo' : 'Choose photo to share'}
						<input
							type="file"
							accept="image/*"
							onChange={(e) => {
								const file = e.target.files?.[0];
								if (!file) return;
								if (!navigator.canShare({ files: [file], text: prompt })) {
									setPhoto(undefined);
									setMessage(
										'Attach the photo directly in your chat app instead.',
									);
									return;
								}
								setPhoto(file);
								setMessage(
									'Share sends the original photo and prompt to the app you choose.',
								);
							}}
						/>
					</label>
					{photo && (
						<button type="button" onClick={share}>
							Share photo
						</button>
					)}
				</div>
			)}
			<div className="transfer-actions">
				<a
					href={'https://chatgpt.com/?q=' + encodeURIComponent(prompt)}
					target="_blank"
					rel="noreferrer"
				>
					Open ChatGPT <ExternalLink />
				</a>
				<button type="button" onClick={copy}>
					<Copy />
					Copy prompt
				</button>
			</div>
			{message && <p role="status">{message}</p>}
			{message.startsWith('Select') && (
				<textarea readOnly value={prompt} onFocus={(e) => e.target.select()} />
			)}
			<p>
				Open “Review meal” in the reply or paste the meal line here. The link
				may appear in your browser history. Check the portion size before
				saving.
			</p>
			<input
				type="text"
				placeholder="Paste meal name | calories"
				aria-label="Paste estimate"
				onChange={(e) => {
					const meal = pastedMeal(e.target.value);
					if (meal) {
						apply(meal);
						setMessage('Estimate added. Check the details before saving.');
					} else
						setMessage(
							'Paste the line with the meal name, a | and the calorie number.',
						);
				}}
			/>
		</details>
	);
}

function ScaleHelp() {
	return (
		<details className="transfer">
			<summary>
				<Scale />
				Use an iPhone Shortcut
				<ChevronDown />
			</summary>
			<p>
				If you use VeSync, allow it to write weight to Apple Health. Check that
				your latest weigh-in appears in Health first.
			</p>
			<ol>
				<li>
					In Shortcuts, create a shortcut with <b>Find Health Samples</b>.
					Filter for Weight, sort by Start Date with the latest first, and limit
					to one.
				</li>
				<li>
					Get the sample’s Value and convert the measurement to pounds. Use{' '}
					<b>Get Numbers from Input</b> for the number alone.
				</li>
				<li>
					Get the same sample’s Start Date and use <b>Format Date</b> with the
					custom format <code>yyyy-MM-dd</code>.
				</li>
				<li>
					Add a URL using the two Shortcut variables in place of NUMBER and
					DATE. Use <b>Open URLs</b> to review it in Fitness.
				</li>
			</ol>
			<code>{location.origin}/#fitness/weight?lb=NUMBER&amp;date=DATE</code>
			<p>
				For kilograms, convert to kilograms and replace lb with kg. The reading
				will appear in your browser history. Save it only after checking the
				date and weight.
			</p>
		</details>
	);
}

function WeightChart({
	entries,
	unit,
}: {
	entries: DailyEntry[];
	unit: 'lb' | 'kg';
}) {
	const values = weightSeries(entries, unit).slice(-30);
	if (values.length < 2) return null;
	const min = Math.min(...values.map((i) => i.value)),
		max = Math.max(...values.map((i) => i.value));
	const start = Date.parse(values[0].date),
		end = Date.parse(values.at(-1)!.date);
	const points = values.map((i) => [
		4 + ((Date.parse(i.date) - start) / (end - start)) * 212,
		max === min ? 28 : 51 - ((i.value - min) / (max - min)) * 46,
	]);
	return (
		<figure>
			<svg
				viewBox="0 0 220 56"
				role="img"
				aria-label={
					'Weight trend, ' +
					values[0].value.toFixed(1) +
					' to ' +
					values.at(-1)!.value.toFixed(1) +
					' ' +
					unit
				}
			>
				<polyline
					points={points.map((p) => p.join(',')).join(' ')}
					fill="none"
					stroke="currentColor"
					strokeWidth="2"
					strokeLinejoin="round"
				/>
				{points.map(([x, y], i) => (
					<circle key={i} cx={x} cy={y} r="3" fill="currentColor">
						<title>
							{dateLabel(values[i].date)} · {values[i].value.toFixed(1)} {unit}
						</title>
					</circle>
				))}
			</svg>
			<figcaption>
				{dateLabel(values[0].date)} – {dateLabel(values.at(-1)!.date)}
			</figcaption>
		</figure>
	);
}

function EntryPage({
	initial,
	existing,
	save,
	close,
	error,
	busy,
	imported,
}: {
	initial: DailyEntry;
	existing?: DailyEntry;
	save: (item: DailyEntry, remove?: boolean) => Promise<boolean>;
	close: (date?: string) => void;
	error: string;
	busy: boolean;
	imported: boolean;
}) {
	const [draft, setDraft] = useState(initial);
	const meal = draft.kind === 'meal';
	const patch = (change: Partial<DailyEntry>) =>
		setDraft((d) => ({ ...d, ...change }));
	async function persist(remove = false) {
		const item = meal ? draft : { ...draft, id: draft.date, title: 'Weight' };
		if (await save(item, remove)) close(draft.date);
	}
	const noun = meal ? 'meal' : 'weight';
	return (
		<Editor
			page
			title={(imported ? 'Review ' : existing ? 'Edit ' : 'Log ') + noun}
			submit={'Save ' + noun}
			onClose={() => close()}
			onSave={() => persist()}
			onDelete={existing && !imported ? () => persist(true) : undefined}
			busy={busy}
			error={error}
		>
			<div className="daily-editor">
				<div className="fields">
					{meal && (
						<label>
							Meal
							<input
								required
								pattern=".*\S.*"
								maxLength={100}
								value={draft.title}
								onChange={(e) => patch({ title: e.target.value })}
							/>
						</label>
					)}
					<div className={meal ? '' : 'session-info'}>
						<label>
							{meal ? 'Calories (kcal)' : 'Body weight'}
							<input
								type="number"
								required
								inputMode={meal ? 'numeric' : 'decimal'}
								min={meal ? 0 : 0.01}
								step={meal ? 1 : 'any'}
								value={draft.value}
								onChange={(e) => patch({ value: e.target.value })}
							/>
						</label>
						{!meal && (
							<label>
								Unit
								<select
									value={draft.unit}
									onChange={(e) =>
										patch({ unit: e.target.value === 'kg' ? 'kg' : 'lb' })
									}
								>
									<option>lb</option>
									<option>kg</option>
								</select>
							</label>
						)}
					</div>
					<label>
						Date
						<input
							type="date"
							required
							readOnly={!meal && !!existing && !imported}
							value={draft.date}
							onChange={(e) => patch({ date: e.target.value })}
						/>
					</label>
					{!meal && (
						<p className="muted">
							One reading per day. Saving replaces the weight for this date.
						</p>
					)}
					{meal && imported && (
						<p className="muted">
							This is an estimate. Check the serving size and calories before
							saving.
						</p>
					)}
				</div>
				{meal ? (
					<PhotoEstimate day={draft.date} apply={patch} />
				) : (
					<ScaleHelp />
				)}
			</div>
		</Editor>
	);
}

export function Daily({
	uid,
	day,
	view,
	params,
	onSaved,
}: {
	uid: string;
	day: string;
	view?: 'meal' | 'weight';
	params?: string;
	onSaved: (date: string) => void;
}) {
	const { items, create, save, loading, busy, error } = useBook<DailyEntry>(
		uid,
		'daily',
	);
	const [show, setShow] = useState(false);
	if (loading) return <Status error={error} />;
	const query = new URLSearchParams(params);
	const date = readDate(query, day);
	const entries = items.filter((e) => e.date === date);
	const meals = entries.filter((e) => e.kind === 'meal');
	const weights = items
		.filter((e) => e.kind === 'weight' && e.date <= date)
		.sort((a, b) => b.date.localeCompare(a.date));
	const weight = weights[0];
	const unit = weight?.unit === 'kg' ? 'kg' : 'lb';
	if (view) {
		const imported = view === 'meal' ? readMeal(query) : readWeight(query);
		const existing =
			view === 'meal'
				? !imported
					? items.find((e) => e.kind === 'meal' && e.id === query.get('id'))
					: undefined
				: weights.find((w) => w.date === date);
		const initial: DailyEntry = {
			...create(),
			date,
			kind: view,
			unit: view === 'meal' ? 'kcal' : unit,
			value: '',
			...existing,
			...imported,
		};
		return (
			<EntryPage
				key={view + params}
				initial={initial}
				existing={existing}
				imported={!!imported}
				busy={busy}
				save={save}
				error={error}
				close={(d) => {
					if (d) onSaved(d);
					else location.replace('#fitness');
				}}
			/>
		);
	}
	return (
		<section className="daily">
			<h2>{date === localDay() ? 'Today' : dateLabel(date)}</h2>
			<div className="metrics">
				<div>
					<h3>
						<Utensils />
						Calories
					</h3>
					<strong>
						{calories(entries).toLocaleString()} <small>kcal</small>
					</strong>
					<div className="metric-actions">
						<a href={'#fitness/meal?date=' + date}>
							<Plus />
							Log meal
						</a>
						{!!meals.length && (
							<button aria-expanded={show} onClick={() => setShow(!show)}>
								{meals.length} {meals.length === 1 ? 'meal' : 'meals'}
								<ChevronDown />
							</button>
						)}
					</div>
					{show &&
						meals.map((m) => (
							<a
								key={m.id}
								className="meal-row"
								href={'#fitness/meal?id=' + m.id + '&date=' + date}
							>
								{m.title}
								<span>{m.value} kcal</span>
							</a>
						))}
				</div>
				<div>
					<h3>
						<Scale />
						Body weight
					</h3>
					<strong>
						{weight?.value || '—'} <small>{unit}</small>
					</strong>
					<WeightChart entries={weights} unit={unit} />
					<div className="metric-actions">
						<a href={'#fitness/weight?date=' + date}>
							{weight?.date === date ? (
								'Edit weight'
							) : (
								<>
									<Plus />
									Log weight
								</>
							)}
						</a>
						{weight && weight.date !== date && (
							<span>Last on {dateLabel(weight.date)}</span>
						)}
					</div>
				</div>
			</div>
		</section>
	);
}
