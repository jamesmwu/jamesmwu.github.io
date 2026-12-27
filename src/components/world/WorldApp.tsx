import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
	ArrowLeft,
	ArrowLeftRight,
	ArrowUpRight,
	Check,
	ChevronRight,
	CircleCheck,
	Flag,
	House,
	Inbox,
	Layers,
	Link2,
	Map,
	MessageCircle,
	Mountain,
	Pencil,
	Plus,
	Sailboat,
	Sprout,
	Star,
	Upload,
} from 'lucide-react';
import type {
	NodeProgress,
	PriorityItem,
	WorldApi,
	WorldIsland,
	WorldNode,
	WorldTarget,
} from '@/types/world';
import { WorldCanvas } from '@/world/WorldCanvas';
import { ends, keyOf, linksFor, resolve, starter, suggestions, tasks } from '@/world/worldModel';
import { Editor, type EditorMode } from './Editor';
import './world.css';

interface WorldAppProps {
	api: WorldApi;
	demo?: boolean;
	onOpenPublicSite: () => void;
}

function IslandIcon({ island }: { island: WorldIsland }) {
	const Icon =
		island.biome === 'peak'
			? Mountain
			: island.biome === 'harbor'
				? Sailboat
				: island.biome === 'studio'
					? House
					: Sprout;
	return (
		<span
			className="island-icon"
			style={{
				backgroundColor: `color-mix(in srgb, ${island.color} 26%, white)`,
				color: `color-mix(in srgb, ${island.color} 60%, #142039)`,
			}}
		>
			<Icon />
		</span>
	);
}

function count(n: number, singular: string) {
	return n + ' ' + singular + (n === 1 ? '' : 's');
}

function Goal({ progress }: { progress: NodeProgress }) {
	if (progress.kind === 'countdown') {
		if (!progress.date) return null;
		const date = new Date(progress.date.slice(0, 10) + 'T00:00:00');
		const days = Math.round((date.getTime() - new Date().setHours(0, 0, 0, 0)) / 86400000);
		return (
			<p>
				{progress.label || 'Due'} · {date.toLocaleDateString()} ·{' '}
				{days > 0 ? count(days, 'day') + ' left' : days === 0 ? 'Today' : 'Past due'}
			</p>
		);
	}
	return (
		<div className="goal">
			<p>
				{progress.label || 'Goal'} · {progress.current ?? 0} / {progress.target ?? 1} {progress.unit}
			</p>
			<progress value={progress.current ?? 0} max={progress.target || 1} />
		</div>
	);
}

type Page = WorldTarget | 'inbox' | 'tasks' | undefined;

export function WorldApp({ api, demo, onOpenPublicSite }: WorldAppProps) {
	const { data } = api;
	const [history, navigate] = useState<Page[]>([]);
	const [editor, edit] = useState<EditorMode>();
	const [hover, highlight] = useState<WorldTarget>();
	const [message, notify] = useState('');
	const [busy, setBusy] = useState(false);
	const [draft, setDraft] = useState('');
	const panel = useRef<HTMLElement>(null);
	const valid = useMemo(
		() =>
			history.filter((entry) => {
				if (typeof entry !== 'object') return true;
				if (entry.kind === 'connection') return data.connections.some((row) => row.id === entry.id);
				return !!resolve(data, entry).island;
			}),
		[data, history]
	);
	const page = valid.at(-1);
	const target = typeof page === 'object' ? page : undefined;
	const place = target?.kind === 'connection' ? undefined : target;
	const { island, node } = resolve(data, place);
	const link =
		target?.kind === 'connection' ? data.connections.find((row) => row.id === target.id) : undefined;
	const projects = data.nodes.filter((n) => n.islandId === island?.id);
	const updates = data.updates.filter((row) => !row.dismissed);
	const links = linksFor(data, place);
	const pending = data.nodes
		.flatMap((n) => n.priorities.filter((p) => !p.completed).map((task) => ({ task, parent: n })))
		.sort((a, b) => Number(b.task.pinned) - Number(a.task.pinned));
	const completed = node?.priorities.filter((task) => task.completed) ?? [];
	const suggested = node ? suggestions(data, node) : [];
	const open = useCallback((next?: Page) => {
		highlight(undefined);
		navigate((prev) => {
			if (!next) return [];
			const last = prev.at(-1);
			if (typeof last === 'object' && typeof next === 'object' && keyOf(last) === keyOf(next))
				return prev;
			return [...prev.slice(-30), next];
		});
	}, []);
	const back = useCallback(() => {
		highlight(undefined);
		navigate(valid.slice(0, -1));
	}, [valid]);
	useEffect(() => {
		panel.current?.scrollTo(0, 0);
		setDraft('');
	}, [page]);
	useEffect(() => {
		if (!message) return;
		const timer = window.setTimeout(() => notify(''), 4000);
		return () => window.clearTimeout(timer);
	}, [message]);
	useEffect(() => {
		function key(event: KeyboardEvent) {
			if (
				editor ||
				event.target instanceof HTMLInputElement ||
				event.target instanceof HTMLTextAreaElement ||
				event.altKey ||
				event.metaKey ||
				event.ctrlKey
			)
				return;
			if (event.key === 'Escape') back();
			if (/^[1-9]$/.test(event.key)) {
				const item = data.islands[Number(event.key) - 1];
				if (item) open({ kind: 'island', id: item.id });
			}
		}
		window.addEventListener('keydown', key);
		return () => window.removeEventListener('keydown', key);
	}, [back, data.islands, editor, open]);

	async function save(changes: Parameters<WorldApi['save']>[0], clearDraft = false) {
		if (busy) return;
		setBusy(true);
		try {
			await api.save(changes);
			if (clearDraft) setDraft('');
		} catch (err) {
			notify(err instanceof Error ? err.message : 'Could not save changes.');
		} finally {
			setBusy(false);
		}
	}

	function interactive(item: WorldTarget) {
		return {
			onClick: () => open(item),
			onMouseEnter: () => highlight(item),
			onMouseLeave: () => highlight(undefined),
			onFocus: () => highlight(item),
			onBlur: () => highlight(undefined),
		};
	}

	function taskRow(task: PriorityItem, parent: WorldNode) {
		function patch(changes: Partial<PriorityItem>) {
			void save({
				nodes: [
					{
						...parent,
						priorities: parent.priorities.map((p) => (p.id === task.id ? { ...p, ...changes } : p)),
					},
				],
			});
		}
		const parentIsland = data.islands.find((i) => i.id === parent.islandId);
		return (
			<div className="task" key={parent.id + ':' + task.id}>
				<input
					type="checkbox"
					checked={task.completed}
					disabled={busy}
					aria-label={task.text}
					onChange={() => patch({ completed: !task.completed })}
				/>
				<div className="grow">
					<button className="task-text" onClick={() => edit({ kind: 'task', task, nodeId: parent.id })}>
						{task.text}
					</button>
					{!node && (
						<button className="path" onClick={() => open({ kind: 'node', id: parent.id })}>
							{parentIsland?.title} / {parent.title}
						</button>
					)}
				</div>
				{!task.completed && (
					<button
						className="icon"
						aria-label={(task.pinned ? 'Unpin ' : 'Pin ') + task.text}
						disabled={busy}
						aria-pressed={task.pinned}
						onClick={() => patch({ pinned: !task.pinned })}
					>
						<Star />
					</button>
				)}
			</div>
		);
	}

	function connections() {
		const choices = data.islands.length + data.nodes.length;
		if (choices < 2 && !links.length) return null;
		return (
			<section>
				<div className="row">
					<h3>Connections</h3>
					<button className="text-btn" onClick={() => edit({ kind: 'connect', from: place })}>
						<Plus />
						Connect
					</button>
				</div>
				{!links.length && !suggested.length && (
					<p>Link two islands or projects to show how they relate.</p>
				)}
				{links.map((c) => {
					const [a, b] = ends(c).map((end) => resolve(data, end));
					const paths = a.node || b.node;
					return (
						<button
							key={c.id}
							className="entry relation"
							{...interactive({ kind: 'connection', id: c.id })}
						>
							<span className="grow">
								<strong>
									{a.title} <ArrowLeftRight /> {b.title}
								</strong>
								{paths && !node && (
									<small>
										{a.island?.title}
										{a.island !== b.island && ' ↔ ' + b.island?.title}
									</small>
								)}
								{c.label && <small>{c.label}</small>}
							</span>
							<ChevronRight />
						</button>
					);
				})}
				{suggested.slice(0, 3).map((other) => (
					<button
						className="entry"
						key={other.id}
						onClick={() => edit({ kind: 'connect', from: place, to: { kind: 'node', id: other.id } })}
					>
						<Link2 />
						<span className="grow">
							Connect to {other.title}?<small>Referenced in notes or tasks</small>
						</span>
						<ChevronRight />
					</button>
				))}
			</section>
		);
	}

	function sidebar() {
		if (page === 'inbox')
			return (
				<>
					<h2>Inbox</h2>
					{!updates.length && <p>You’re all caught up.</p>}
					{updates.map((update) => {
						const project = data.nodes.find((n) => n.id === update.nodeId);
						const parent = data.islands.find((row) => row.id === update.islandId);
						return (
							<article key={update.id}>
								{parent && (
									<button
										className="path"
										onClick={() =>
											open(
												project ? { kind: 'node', id: project.id } : { kind: 'island', id: parent.id }
											)
										}
									>
										{parent.title}
										{project && ' / ' + project.title}
									</button>
								)}
								<strong>{update.title}</strong>
								<p>{update.body}</p>
								<div className="row">
									<button
										disabled={busy}
										className="text-btn"
										onClick={() => edit({ kind: 'task', update })}
									>
										<Plus />
										Add as task
									</button>
									<button
										disabled={busy}
										onClick={() => void save({ updates: [{ ...update, dismissed: true }] })}
									>
										Dismiss
									</button>
								</div>
							</article>
						);
					})}
				</>
			);
		if (page === 'tasks')
			return (
				<>
					<div className="row">
						<h2>Open tasks</h2>
						<button className="text-btn" onClick={() => edit({ kind: 'task' })}>
							<Plus />
							Add tasks
						</button>
					</div>
					{!pending.length && <p>No open tasks.</p>}
					{pending.map(({ task, parent }) => taskRow(task, parent))}
				</>
			);
		if (!target)
			return (
				<>
					<div className="row">
						<h2>Islands</h2>
						<button className="text-btn" onClick={() => edit({ kind: 'new-island' })}>
							<Plus />
							New island
						</button>
					</div>
					{data.islands.map((row) => {
						const nodes = data.nodes.filter((n) => n.islandId === row.id);
						const total = pending.filter(({ parent }) => parent.islandId === row.id).length;
						return (
							<button className="entry" key={row.id} {...interactive({ kind: 'island', id: row.id })}>
								<IslandIcon island={row} />
								<span className="grow">
									<strong>{row.title}</strong>
									<small>
										{count(nodes.length, 'project')}
										{total ? ' · ' + count(total, 'open task') : ''}
									</small>
								</span>
								<ChevronRight />
							</button>
						);
					})}
					{connections()}
				</>
			);
		if (!link && !island)
			return (
				<button className="text-btn" onClick={() => open()}>
					Return to map
				</button>
			);
		return (
			<>
				<div className="row">
					<h2>{link ? 'Connection' : (node?.title ?? island?.title)}</h2>
					<button
						className="icon"
						aria-label={'Edit ' + (link ? 'connection' : node ? 'project' : 'island')}
						onClick={() => edit({ kind: 'edit', target })}
					>
						<Pencil />
					</button>
				</div>
				{link && (
					<>
						{link.label && <p>{link.label}</p>}
						<div className="endpoints">
							{ends(link).map((end) => {
								const item = resolve(data, end);
								return (
									<button
										className="entry"
										disabled={!item.island}
										key={keyOf(end)}
										{...interactive(end)}
									>
										{item.island && <IslandIcon island={item.island} />}
										<span className="grow">
											<strong>{item.title}</strong>
											<small>{item.node ? item.island?.title + ' / Project' : 'Island'}</small>
										</span>
										<ChevronRight />
									</button>
								);
							})}
						</div>
					</>
				)}
				{island && !node && (
					<>
						<div className="row">
							<h3>Projects</h3>
							<button
								className="text-btn"
								onClick={() => edit({ kind: 'new-project', islandId: island.id })}
							>
								<Plus />
								New project
							</button>
						</div>
						{!projects.length && (
							<p>Add a project to put its landmark on this island and start tracking tasks.</p>
						)}
						{projects.map((project) => {
							const done = project.priorities.filter((p) => p.completed).length;
							return (
								<button
									className="entry"
									key={project.id}
									{...interactive({ kind: 'node', id: project.id })}
								>
									<Flag />
									<span className="grow">
										<strong>{project.title}</strong>
										<small>
											{project.priorities.length
												? done + ' of ' + project.priorities.length + ' tasks done'
												: 'No tasks'}
										</small>
									</span>
									<ChevronRight />
								</button>
							);
						})}
					</>
				)}
				{node && (
					<>
						{node.notes && <p className="notes">{node.notes}</p>}
						{node.progress && <Goal progress={node.progress} />}
						<div className="row">
							<h3>Tasks</h3>
							{!!node.priorities.length && (
								<small>
									{completed.length} of {node.priorities.length} done
								</small>
							)}
						</div>
						{!!node.priorities.length && (
							<progress max={node.priorities.length} value={completed.length} />
						)}
						{pending.filter((row) => row.parent.id === node.id).map(({ task }) => taskRow(task, node))}
						<form
							className="quick-task"
							onSubmit={(event) => {
								event.preventDefault();
								if (draft.trim())
									void save(
										{ nodes: [{ ...node, priorities: [...node.priorities, ...tasks(draft)] }] },
										true
									);
							}}
						>
							<textarea
								aria-label="New tasks"
								rows={draft.includes('\n') ? 3 : 1}
								readOnly={busy}
								placeholder="Add or paste tasks…"
								value={draft}
								onChange={(event) => setDraft(event.target.value)}
								onKeyDown={(event) => {
									if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
										event.preventDefault();
										event.currentTarget.form?.requestSubmit();
									}
								}}
							/>
							<button className="icon" aria-label="Add tasks" disabled={busy || !draft.trim()}>
								<Plus />
							</button>
						</form>
						{!!completed.length && (
							<details>
								<summary>Completed ({completed.length})</summary>
								{completed.map((task) => taskRow(task, node))}
							</details>
						)}
					</>
				)}
				{!link && connections()}
			</>
		);
	}

	if (api.loading) return <div className="world-shell world-loading">Loading world…</div>;
	const context = [island?.title, node?.title].filter(Boolean).join(' · ') || link?.label || 'Overview';
	return (
		<div className="world-shell">
			<header className="world-header">
				<button className="brand" onClick={() => open()}>
					<Layers />
					<span>{data.config.title || 'Floating Worlds'}</span>
					{demo && <small>Demo</small>}
				</button>
				<nav>
					{!api.empty && (
						<>
							<button aria-label="Inbox" onClick={() => (page === 'inbox' ? back() : open('inbox'))}>
								<Inbox />
								<span>Inbox</span>
								{!!updates.length && <b>{updates.length}</b>}
							</button>
							<button aria-label="Ask Grok" onClick={() => edit({ kind: 'ask', context })}>
								<MessageCircle />
								<span>Ask Grok</span>
							</button>
						</>
					)}
					<button aria-label="Public site" onClick={onOpenPublicSite}>
						<span>Public site</span>
						<ArrowUpRight />
					</button>
				</nav>
			</header>
			<div className="sky" aria-hidden="true">
				<i />
				<i />
				<i />
				<i />
				<i />
			</div>
			{api.error ? (
				<div className="welcome">
					<h2>Couldn’t load your world</h2>
					<p role="alert">{api.error}</p>
					<button className="primary" onClick={() => window.location.reload()}>
						Retry
					</button>
				</div>
			) : api.empty ? (
				<div className="welcome">
					<Layers />
					<h2>Start your world</h2>
					<p>
						Each island holds projects and their tasks. Connect projects across islands to see how they
						fit together.
					</p>
					<button className="primary" disabled={busy} onClick={() => void save(starter())}>
						<Check />
						Start with Work, Home & Health
					</button>
					<button disabled={busy} onClick={() => edit({ kind: 'new-island' })}>
						<Plus />
						Create my first island
					</button>
					<button className="text-btn" disabled={busy} onClick={() => edit({ kind: 'import' })}>
						<Upload />
						Import JSON
					</button>
				</div>
			) : (
				<>
					<main className="world-map">
						<WorldCanvas data={data} target={target} hover={hover} open={open} highlight={highlight} />
					</main>
					<aside ref={panel} className="world-panel">
						{!target && page !== 'inbox' && data.nodes.length > 0 ? (
							<div className="tabs">
								<button aria-pressed={!page} onClick={() => open()}>
									<Map />
									Map
								</button>
								<button aria-pressed={page === 'tasks'} onClick={() => open('tasks')}>
									<CircleCheck />
									Tasks {pending.length || ''}
								</button>
							</div>
						) : (
							page && (
								<div className="crumbs">
									<button onClick={back} aria-label="Back">
										<ArrowLeft />
									</button>
									<button onClick={() => open()}>Map</button>
									{node && island && (
										<>
											<ChevronRight />
											<button onClick={() => open({ kind: 'island', id: island.id })}>
												{island.title}
											</button>
										</>
									)}
								</div>
							)
						)}
						{sidebar()}
					</aside>
				</>
			)}
			{editor && (
				<Editor mode={editor} api={api} close={() => edit(undefined)} open={open} notify={notify} />
			)}
			{message && (
				<div className="world-toast" role="status">
					{message}
				</div>
			)}
		</div>
	);
}
