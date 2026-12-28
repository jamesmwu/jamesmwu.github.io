import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
	ArrowUp,
	ArrowUpRight,
	BookOpen,
	Music,
	Castle,
	Check,
	ChevronDown,
	ChevronRight,
	CirclePlus,
	HardHat,
	House,
	ListChecks,
	Mountain,
	Palmtree,
	PanelRightClose,
	Pencil,
	Plus,
	Rocket,
	Telescope,
	Trees,
	Wind,
	X,
} from 'lucide-react';
import { createId } from '@/lib/ids';
import type { Changes, Island, Task, WorldApi } from '@/types/world';
import { addTasks, outline } from '@/world/worldModel';
import { landscape } from '@/world/landscapes';
import { WorldCanvas } from '@/world/WorldCanvas';
import { IslandEditor, TaskEditor, DestinationPicker, type Destination } from './Editor';
import { Sky } from './Sky';
import './world.css';

const icons = {
	music: Music,
	books: BookOpen,
	coast: Palmtree,
	city: HardHat,
	grove: Trees,
	keep: Castle,
	dome: Telescope,
	space: Rocket,
	summit: Mountain,
	studio: Wind,
	cottage: House,
};

function IslandMark({ island }: { island: Island }) {
	const theme = landscape(island).id;
	const Icon = icons[theme];
	return (
		<span className={'island-mark ' + theme}>
			<Icon />
		</span>
	);
}

function blank(order: number): Island {
	return { id: createId('island'), title: '', order };
}

export function WorldApp({
	api,
	demo,
	onOpenPublicSite,
}: {
	api: WorldApi;
	demo?: boolean;
	onOpenPublicSite: () => void;
}) {
	const { data } = api;
	const tree = useMemo(() => outline(data), [data]);
	const [busy, setBusy] = useState(false);
	const [hidden, hide] = useState(false);
	const [menu, toggle] = useState(false);
	const [editing, setEditing] = useState<string>();
	const [draft, setDraft] = useState<Island>();
	const [initial, setInitial] = useState(() => blank(1));
	const [focus, setFocus] = useState<{ id: string | null }>({ id: null });
	const [where, setWhere] = useState<Destination>();
	const [text, setText] = useState('');
	const [error, report] = useState('');
	const [undo, setUndo] = useState<Task>();
	const input = useRef<HTMLTextAreaElement>(null);
	const panel = useRef<HTMLElement>(null);
	const scrollToRow = useCallback((key: string) => {
		requestAnimationFrame(() => {
			const row = panel.current?.querySelector<HTMLElement>('[data-row="' + CSS.escape(key) + '"]');
			row?.scrollIntoView({ block: 'nearest' });
		});
	}, []);
	const directory = useRef<HTMLDivElement>(null);
	const first = !data.islands.length;
	const preview = draft ?? (first ? initial : undefined);
	const original = data.islands.find((i) => i.id === draft?.id);
	const editTask = editing ? tree.byId.get(editing) : undefined;
	const destinationIsland = data.islands.find((i) => i.id === where?.islandId) ?? data.islands[0];
	const parent = where?.parentId ? tree.byId.get(where.parentId) : undefined;
	const parentId =
		parent && !parent.completed && parent.islandId === destinationIsland?.id ? parent.id : null;
	const [rendered, setRendered] = useState<Island | undefined>(preview);
	useEffect(() => {
		if (preview === rendered) return;
		if (preview === undefined || preview.id !== rendered?.id) {
			setRendered(preview);
			return;
		}
		const timer = window.setTimeout(() => setRendered(preview), 200);
		return () => clearTimeout(timer);
	}, [preview, rendered]);
	const sample = rendered && preview?.id === rendered.id ? rendered : preview;
	const islands = useMemo(() => (sample ? [sample] : data.islands), [sample, data.islands]);

	function cancel() {
		setDraft(undefined);
		setEditing(undefined);
		report('');
	}

	const fly = useCallback(
		(id: string | null) => {
			setFocus({ id });
			toggle(false);
			if (id) {
				setWhere({ islandId: id, parentId: null });
				scrollToRow('island-' + id);
			}
		},
		[scrollToRow]
	);

	function begin(island?: Island) {
		cancel();
		toggle(false);
		hide(false);
		setDraft(island ?? blank(Math.max(0, ...data.islands.map((i) => i.order)) + 1));
	}
	function compose(destination: Destination) {
		setEditing(undefined);
		hide(false);
		setWhere(destination);
		requestAnimationFrame(() => input.current?.focus());
	}
	useEffect(() => {
		if (!undo) return;
		const timer = window.setTimeout(() => setUndo(undefined), 6000);
		return () => window.clearTimeout(timer);
	}, [undo]);
	useEffect(() => {
		function outside(e: PointerEvent) {
			if (!directory.current?.contains(e.target as Node)) toggle(false);
		}
		function escape(e: KeyboardEvent) {
			if (e.key !== 'Escape' || busy) return;
			if (menu) toggle(false);
			else if (draft || editing) cancel();
			else if (hidden) hide(false);
			else setFocus({ id: null });
		}
		document.addEventListener('pointerdown', outside);
		document.addEventListener('keydown', escape);
		return () => {
			document.removeEventListener('pointerdown', outside);
			document.removeEventListener('keydown', escape);
		};
	}, [busy, menu, draft, editing, hidden]);

	async function save(changes: Changes) {
		if (busy) return false;
		setBusy(true);
		report('');
		setUndo(undefined);
		try {
			await api.save(changes);
			return true;
		} catch {
			report('Couldn’t save. Check your connection and try again.');
			return false;
		} finally {
			setBusy(false);
		}
	}
	async function submitEditor(changes: Changes) {
		if (!(await save(changes))) return false;
		cancel();
		if (changes.islands) {
			const created = changes.islands[0];
			fly(created.id);
			if (!original) compose({ islandId: created.id, parentId: null });
		}
		if (changes.removeIsland) {
			setInitial(blank(1));
			fly(null);
		}
		return true;
	}
	async function complete(task: Task) {
		if (await save({ tasks: [{ ...task, completed: true }] })) setUndo(task);
	}

	if (api.loading) return <div className="world-loading">Loading islands…</div>;
	const editorProps = { busy, cancel, save: submitEditor };
	const panelVisible = !hidden || preview || editTask || api.error;
	return (
		<div className={'floating-world' + (panelVisible ? '' : ' expanded')}>
			<Sky />
			{!api.error && (
				<WorldCanvas
					islands={islands}
					focus={focus}
					preview={!!preview}
					onFocus={(id) => (preview ? setFocus({ id: null }) : fly(id))}
				/>
			)}
			<div className="world-tools" ref={directory}>
				{!preview && !api.error && (
					<>
						<button className="glass island-menu" onClick={() => toggle(!menu)} aria-expanded={menu}>
							<Mountain /> Islands <ChevronDown />
						</button>
						<button className="glass create" onClick={() => begin()}>
							<Plus /> New island
						</button>
						{menu && (
							<div className="island-directory glass">
								{data.islands.map((island) => (
									<div className="fw-line" key={island.id}>
										<button onClick={() => fly(island.id)}>
											<IslandMark island={island} />
											{island.title}
										</button>
										<button
											className="fw-icon"
											aria-label={'Edit ' + island.title}
											onClick={() => begin(island)}
										>
											<Pencil />
										</button>
									</div>
								))}
							</div>
						)}
					</>
				)}
				{demo && <small>Demo</small>}
			</div>
			<button className="site-return" aria-label="Public site" onClick={onOpenPublicSite}>
				Public site <ArrowUpRight />
			</button>
			{!panelVisible && (
				<button className="glass reveal" onClick={() => hide(false)}>
					<ListChecks />
					Tasks
				</button>
			)}
			{panelVisible && (
				<aside
					ref={panel}
					className={'logbook glass' + (preview || editTask || api.error ? ' editing' : '')}
				>
					{api.error ? (
						<div>
							<h1>Couldn’t load your islands</h1>
							<p>{api.error}</p>
							<button className="fw-primary" onClick={() => window.location.reload()}>
								Retry
							</button>
						</div>
					) : preview ? (
						<IslandEditor
							{...editorProps}
							key={(first ? 'first-' : 'edit-') + preview.id}
							first={first}
							original={original}
							draft={preview}
							update={setDraft}
						/>
					) : editTask ? (
						<TaskEditor
							{...editorProps}
							task={editTask}
							tree={tree}
							split={() => compose({ islandId: editTask.islandId, parentId: editTask.id })}
						/>
					) : (
						<>
							<div className="fw-line sheet-title">
								<h1>
									Tasks <span>{tree.count}</span>
								</h1>
								<button
									aria-label="Hide tasks"
									title="Hide tasks"
									className="fw-icon"
									onClick={() => hide(true)}
								>
									<PanelRightClose />
								</button>
							</div>
							<div className="leaf-list">
								{!tree.count && (
									<div className="clear">
										<Check />
										<p>{data.tasks.length ? 'All caught up' : 'Add your first task below'}</p>
									</div>
								)}
								{tree.groups.map(({ island, open }) =>
									!open.length ? null : (
										<section
											key={island.id}
											data-row={'island-' + island.id}
											data-focus={island.id === focus.id}
										>
											<div className="fw-line group-title">
												<button onClick={() => fly(island.id)}>
													<IslandMark island={island} />
													{island.title}
												</button>
												<button
													className="fw-icon"
													aria-label={'Add task to ' + island.title}
													title="Add task"
													onClick={() => compose({ islandId: island.id, parentId: null })}
												>
													<Plus />
												</button>
											</div>
											{open.map((task, index) => {
												const path = tree.parents(task);
												return (
													<div key={task.id} data-row={'task-' + task.id}>
														{path.length > 0 && open[index - 1]?.parentId !== task.parentId && (
															<div className="ancestry">
																{path.map((parent, i) => (
																	<span key={parent.id}>
																		{i > 0 && <ChevronRight />}
																		<button onClick={() => setEditing(parent.id)}>{parent.title}</button>
																	</span>
																))}
															</div>
														)}
														<div className={path.length ? 'leaf nested' : 'leaf'}>
															<button
																className="tick"
																disabled={busy}
																aria-label={'Complete ' + task.title}
																onClick={() => void complete(task)}
															>
																<Check />
															</button>
															<button className="leaf-name" onClick={() => setEditing(task.id)}>
																{task.title}
															</button>
															<button
																className="fw-icon split"
																aria-label={'Add subtask to ' + task.title}
																title="Add subtask"
																onClick={() => compose({ islandId: island.id, parentId: task.id })}
															>
																<CirclePlus />
															</button>
														</div>
													</div>
												);
											})}
										</section>
									)
								)}
							</div>
							<form
								className="composer"
								onSubmit={async (e) => {
									e.preventDefault();
									const tasks = addTasks(text, destinationIsland.id, parentId);
									if (tasks.length && (await save({ tasks }))) {
										setText('');
										scrollToRow('task-' + tasks.at(-1)!.id);
										input.current?.focus();
									}
								}}
							>
								<div className="fw-line">
									<textarea
										ref={input}
										aria-label="New task"
										rows={Math.min(4, text.split('\n').length)}
										value={text}
										placeholder={parentId ? 'Add a subtask…' : 'Add a task…'}
										readOnly={busy}
										onChange={(e) => setText(e.target.value)}
										onKeyDown={(e) => {
											if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
												e.preventDefault();
												e.currentTarget.form?.requestSubmit();
											}
										}}
									/>
									<button aria-label="Add task" disabled={!text.trim() || busy}>
										<ArrowUp />
									</button>
								</div>
								<div className="where">
									<IslandMark island={destinationIsland} />
									<DestinationPicker
										tree={tree}
										destination={{ islandId: destinationIsland.id, parentId }}
										select={setWhere}
									/>
									{parentId && (
										<button
											type="button"
											aria-label="Back to island"
											onClick={() => compose({ islandId: destinationIsland.id, parentId: null })}
										>
											<X />
										</button>
									)}
								</div>
							</form>
						</>
					)}
					{error && <p role="alert">{error}</p>}
				</aside>
			)}
			{undo && (
				<div className="undo" role="status">
					Task completed <button onClick={() => void save({ tasks: [undo] })}>Undo</button>
				</div>
			)}
		</div>
	);
}
