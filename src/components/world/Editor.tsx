import { useEffect, useRef, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import type {
	NodeProgress,
	PriorityItem,
	WorldApi,
	WorldData,
	WorldTarget,
	WorldUpdate,
} from '@/types/world';
import { GROKBOT_AGENT_URL, WORLD_CONTEXT_HOST } from '@/constants/grokbot';
import { parseWorldSeed } from '@/world/normalize';
import {
	ends,
	keyOf,
	lines,
	makeLink,
	newIsland,
	newProject,
	resolve,
	tasks,
	type Place,
} from '@/world/worldModel';

export type EditorMode =
	| { kind: 'new-island' }
	| { kind: 'new-project'; islandId: string }
	| { kind: 'connect'; from?: Place; to?: Place }
	| { kind: 'edit'; target: WorldTarget }
	| { kind: 'task'; nodeId?: string; task?: PriorityItem; update?: WorldUpdate }
	| { kind: 'import' }
	| { kind: 'ask'; context: string };

const models = [
	'tower',
	'workshop',
	'rocket',
	'lantern',
	'cottage',
	'tree',
	'park',
	'track',
	'mountain',
	'pavilion',
	'lighthouse',
	'house',
	'observatory',
	'crystal',
	'flag',
];
const biomes = ['studio', 'garden', 'peak', 'harbor'];

function ProgressFields({ value }: { value?: NodeProgress | null }) {
	const [kind, setKind] = useState(value?.kind ?? '');
	return (
		<>
			<label>
				Extra goal
				<select value={kind} name="progress" onChange={(event) => setKind(event.target.value)}>
					<option value="">Task progress only</option>
					<option value="target">Number target</option>
					<option value="bar">Progress bar</option>
					<option value="countdown">Due date</option>
				</select>
			</label>
			{kind && (
				<>
					<label>
						Goal name
						<input name="label" defaultValue={value?.label} placeholder="Weekly miles" />
					</label>
					{kind === 'countdown' ? (
						<label>
							Due date
							<input type="date" required name="date" defaultValue={value?.date} />
						</label>
					) : (
						<div className="fields">
							<label>
								Current
								<input
									type="number"
									step="any"
									required
									name="current"
									defaultValue={value?.current ?? 0}
								/>
							</label>
							<label>
								Target
								<input
									type="number"
									min=".000001"
									step="any"
									required
									name="target"
									defaultValue={value?.target}
								/>
							</label>
							<label>
								Unit
								<input name="unit" defaultValue={value?.unit} />
							</label>
						</div>
					)}
				</>
			)}
		</>
	);
}

function Places({
	data,
	name,
	value,
	onChange,
	exclude,
	optional,
	projectsOnly,
}: {
	data: WorldData;
	name: string;
	value: string;
	onChange: (value: string) => void;
	exclude?: string;
	optional?: boolean;
	projectsOnly?: boolean;
}) {
	return (
		<label>
			{name}
			<select required={!optional} value={value} onChange={(event) => onChange(event.target.value)}>
				<option value="">
					{optional ? 'None' : projectsOnly ? 'Choose a project' : 'Choose an island or project'}
				</option>
				{data.islands.map((island) => (
					<optgroup key={island.id} label={island.title}>
						{projectsOnly && !data.nodes.some((n) => n.islandId === island.id) && (
							<option value={'island:' + island.id}>{island.title} / New project…</option>
						)}
						{!projectsOnly && (
							<option disabled={exclude === 'island:' + island.id} value={'island:' + island.id}>
								{island.title} (island)
							</option>
						)}
						{data.nodes
							.filter((n) => n.islandId === island.id)
							.map((n) => (
								<option key={n.id} disabled={exclude === 'node:' + n.id} value={'node:' + n.id}>
									{island.title} / {n.title}
								</option>
							))}
					</optgroup>
				))}
			</select>
		</label>
	);
}

function readPlace(key: string): Place {
	if (!key) throw new Error('Choose a destination.');
	return key.startsWith('node:')
		? { kind: 'node', id: key.slice(5) }
		: { kind: 'island', id: key.slice(7) };
}

export function Editor({
	mode,
	api,
	close,
	open,
	notify,
}: {
	mode: EditorMode;
	api: WorldApi;
	close: () => void;
	open: (target?: WorldTarget) => void;
	notify: (text: string) => void;
}) {
	const { data } = api;
	const dialog = useRef<HTMLDialogElement>(null);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState('');
	const [confirm, setConfirm] = useState(false);
	const [json, setJson] = useState('');
	const target = mode.kind === 'edit' ? mode.target : undefined;
	const { island, node, title } = resolve(data, target?.kind === 'connection' ? undefined : target);
	const link = target?.kind === 'connection' && data.connections.find((c) => c.id === target.id);
	const connecting = mode.kind === 'connect' || !!link;
	const [a, b] = link ? ends(link) : mode.kind === 'connect' ? [mode.from, mode.to] : [];
	const update = mode.kind === 'task' && mode.update;
	const task = mode.kind === 'task' && mode.task;
	const [from, setFrom] = useState(a ? keyOf(a) : '');
	const [to, setTo] = useState(() => {
		if (mode.kind !== 'task') return b ? keyOf(b) : '';
		const id = mode.nodeId ?? mode.update?.nodeId;
		const candidates = data.nodes.filter((n) => !mode.update || n.islandId === mode.update.islandId);
		const match =
			candidates.find((n) => n.id === id) ?? (candidates.length === 1 ? candidates[0] : null);
		if (match) return 'node:' + match.id;
		if (!candidates.length && mode.update) return 'island:' + mode.update.islandId;
		return '';
	});
	const creating = mode.kind === 'new-island' || mode.kind === 'new-project';
	const subject = link ? 'connection' : node || mode.kind === 'new-project' ? 'project' : 'island';
	const heading =
		mode.kind === 'ask'
			? 'Ask Grok'
			: mode.kind === 'import'
				? 'Import world'
				: mode.kind === 'task'
					? task
						? 'Edit task'
						: 'Add tasks'
					: mode.kind === 'connect'
						? 'New connection'
						: (creating ? 'New ' : 'Edit ') + subject;

	useEffect(() => {
		const el = dialog.current!;
		el.showModal();
		el.querySelector<HTMLElement>('input:not([type=file]), textarea, select')?.focus();
		return () => el.close();
	}, []);

	async function run(action: () => Promise<void>) {
		if (busy) return;
		setBusy(true);
		setError('');
		try {
			await action();
			close();
		} catch (err) {
			setError(err instanceof Error ? err.message : 'Could not save. Try again.');
		} finally {
			setBusy(false);
		}
	}

	async function submit(form: FormData) {
		const get = (name: string) => String(form.get(name) ?? '').trim();
		const name = get('title');
		const label = get('label');
		const list = get('list');
		if (mode.kind === 'ask') {
			if (!list) throw new Error('Enter a question.');
			const context = '[' + WORLD_CONTEXT_HOST + ' · ' + mode.context + ']';
			const prompt = context + ' ' + list;
			if (get('action') === 'webhook' && data.config.webhookUrl) {
				const response = await fetch(data.config.webhookUrl, {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ prompt, context }),
				});
				if (!response.ok) throw new Error('Webhook request failed.');
				notify('Sent to webhook');
			} else {
				await navigator.clipboard.writeText(prompt);
				window.location.href = GROKBOT_AGENT_URL;
				notify('Question copied. Paste it into Grok to send.');
			}
			return;
		}
		if (mode.kind === 'import') {
			await api.save(parseWorldSeed(JSON.parse(json)));
			open();
			return;
		}
		if (mode.kind === 'task') {
			if (!list) throw new Error('Enter a task.');
			const selected = resolve(data, readPlace(to));
			const dest =
				selected.node ?? (selected.island && name ? newProject(selected.island, name, 0) : null);
			if (!dest) throw new Error('Choose a project or enter a project name.');
			const priorities = task
				? dest.priorities.map((p) => (p.id === task.id ? { ...p, text: list } : p))
				: [...dest.priorities, ...tasks(list)];
			await api.save({
				nodes: [{ ...dest, priorities }],
				updates: update ? [{ ...update, dismissed: true }] : [],
			});
			if (!task) open({ kind: 'node', id: dest.id });
			return;
		}
		if (connecting) {
			const connection = makeLink(data, readPlace(from), readPlace(to), label, link || undefined);
			await api.save({ connections: [connection] });
			open({ kind: 'connection', id: connection.id });
			return;
		}
		if (!name) throw new Error('Enter a name.');
		if (creating) {
			const parent =
				mode.kind === 'new-island'
					? newIsland(data, name)
					: data.islands.find((row) => row.id === mode.islandId);
			if (!parent) throw new Error('Island unavailable.');
			const islands = mode.kind === 'new-island' ? [parent] : [];
			const nodes = islands.length
				? lines(list).map((text, i) => newProject(parent, text, i))
				: [newProject(parent, name, data.nodes.filter((n) => n.islandId === parent.id).length, list)];
			const place: Place = islands.length
				? { kind: 'island', id: parent.id }
				: { kind: 'node', id: nodes[0].id };
			const next = { ...data, islands: [...data.islands, ...islands], nodes: [...data.nodes, ...nodes] };
			const connections = to ? [makeLink(next, place, readPlace(to), label)] : [];
			await api.save({ islands, nodes, connections });
			open(place);
		} else if (node) {
			const kind = get('progress');
			const progress: NodeProgress | null =
				kind === 'countdown'
					? { kind, label, date: get('date') }
					: kind === 'target' || kind === 'bar'
						? {
								kind,
								label,
								unit: get('unit'),
								current: Number(get('current')),
								target: Number(get('target')),
							}
						: null;
			await api.save({
				nodes: [{ ...node, title: name, notes: get('notes'), landmarkType: get('model'), progress }],
			});
		} else if (island) {
			await api.save({
				islands: [{ ...island, title: name, biome: get('biome'), color: get('color') }],
			});
		}
	}

	async function remove() {
		if (target) {
			await api.remove(target);
			open(node ? { kind: 'island', id: node.islandId } : undefined);
		} else if (task && mode.kind === 'task') {
			const parent = data.nodes.find((n) => n.id === mode.nodeId);
			if (parent)
				await api.save({
					nodes: [{ ...parent, priorities: parent.priorities.filter((p) => p.id !== task.id) }],
				});
		}
	}

	return (
		<dialog
			className="editor"
			aria-labelledby="editor-title"
			ref={dialog}
			onCancel={(event) => {
				event.preventDefault();
				if (!busy) close();
			}}
		>
			<div className="row">
				<h2 id="editor-title">{confirm ? 'Delete ' + (task ? 'task' : subject) + '?' : heading}</h2>
				<button className="icon" aria-label="Close" disabled={busy} onClick={close}>
					<X />
				</button>
			</div>
			{confirm ? (
				<>
					<p>{task ? task.text : link ? link.label || 'Remove this connection' : title}</p>
					{target && !link && (
						<p>This also removes its {node ? '' : 'projects, '}tasks, connections and updates.</p>
					)}
					<div className="actions">
						<button disabled={busy} onClick={() => setConfirm(false)}>
							Cancel
						</button>
						<button disabled={busy} className="danger" onClick={() => void run(remove)}>
							Delete
						</button>
					</div>
				</>
			) : (
				<form
					onSubmit={(event) => {
						event.preventDefault();
						const form = new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter);
						void run(() => submit(form));
					}}
				>
					<fieldset disabled={busy}>
						{mode.kind === 'import' ? (
							<>
								<label>
									World JSON
									<textarea
										required
										rows={7}
										value={json}
										onChange={(event) => setJson(event.target.value)}
										placeholder='{"islands": [{"id": "work", "title": "Work"}]}'
									/>
								</label>
								<input
									aria-label="Choose JSON file"
									type="file"
									accept=".json,application/json"
									onChange={async (event) => {
										const file = event.target.files?.[0];
										if (file) setJson(await file.text());
									}}
								/>
							</>
						) : mode.kind === 'ask' ? (
							<>
								<p>{mode.context}</p>
								<label>
									Question
									<textarea required name="list" rows={4} />
								</label>
								<p>Paste the copied question in Grok to send it.</p>
							</>
						) : mode.kind === 'task' ? (
							<>
								<label>
									{task ? 'Task' : 'Tasks · one per line'}
									<textarea
										rows={task ? 2 : 4}
										required
										name="list"
										defaultValue={task ? task.text : update ? update.title : ''}
									/>
								</label>
								{!task && <Places name="Project" data={data} projectsOnly value={to} onChange={setTo} />}
								{to.startsWith('island:') && (
									<label>
										New project name
										<input required name="title" placeholder="e.g. Weekly plan" />
									</label>
								)}
							</>
						) : connecting ? (
							<>
								<Places name="From" data={data} value={from} onChange={setFrom} exclude={to} />
								<Places name="To" data={data} value={to} onChange={setTo} exclude={from} />
							</>
						) : (
							<>
								<label>
									Name
									<input
										required
										name="title"
										defaultValue={creating ? '' : title}
										placeholder={subject === 'island' ? 'e.g. Work' : 'e.g. Website launch'}
									/>
								</label>
								{creating && (
									<>
										<label>
											{subject === 'island' ? 'Projects' : 'Tasks'} · one per line
											<textarea
												rows={3}
												name="list"
												placeholder={
													subject === 'island' ? 'Website launch\nHiring' : 'Draft copy\nReview designs'
												}
											/>
										</label>
										{data.islands.length > 0 && (
											<Places
												name="Connect to (optional)"
												data={data}
												value={to}
												onChange={setTo}
												optional
											/>
										)}
									</>
								)}
								{island && !node && (
									<div className="fields">
										<label>
											Landscape
											<select name="biome" defaultValue={island.biome}>
												{Array.from(new Set([...biomes, island.biome])).map((value) => (
													<option key={value}>{value}</option>
												))}
											</select>
										</label>
										<label>
											Color
											<input name="color" type="color" defaultValue={island.color} />
										</label>
									</div>
								)}
								{node && (
									<>
										<label>
											Notes
											<textarea rows={3} name="notes" defaultValue={node.notes} />
										</label>
										<label>
											Landmark
											<select name="model" defaultValue={node.landmarkType}>
												{Array.from(new Set([...models, node.landmarkType])).map((value) => (
													<option key={value}>{value}</option>
												))}
											</select>
										</label>
										<ProgressFields value={node.progress} />
									</>
								)}
							</>
						)}
						{(connecting || (creating && to)) && (
							<label>
								How are they related?
								<input
									name="label"
									defaultValue={link ? link.label : ''}
									placeholder="Optional, e.g. Shares a deadline"
								/>
							</label>
						)}
						<div className="actions">
							{(target || task) && (
								<button type="button" className="delete" onClick={() => setConfirm(true)}>
									<Trash2 />
									Delete
								</button>
							)}
							{mode.kind === 'ask' && data.config.webhookUrl && (
								<button name="action" value="webhook">
									Send to webhook
								</button>
							)}
							<button className="primary">
								{busy
									? 'Working…'
									: mode.kind === 'ask'
										? 'Copy & open Grok'
										: mode.kind === 'import'
											? 'Import'
											: creating
												? 'Create ' + subject
												: mode.kind === 'connect'
													? 'Connect'
													: mode.kind === 'task' && !task
														? 'Add to project'
														: 'Save changes'}
							</button>
						</div>
					</fieldset>
				</form>
			)}
			{error && <p role="alert">{error}</p>}
		</dialog>
	);
}
