import { useState } from 'react';
import { ArrowRight, ChevronDown, Trash2, X } from 'lucide-react';
import type { Changes, Island, Task } from '@/types/world';
import { landscape, landscapes } from '@/world/landscapes';
import { moveTask, type Outline } from '@/world/worldModel';

interface Common {
	busy: boolean;
	cancel: () => void;
	save: (changes: Changes) => Promise<boolean>;
}

export function IslandEditor({
	original,
	draft,
	update,
	busy,
	cancel,
	save,
	first,
}: Common & {
	first: boolean;
	original?: Island;
	draft: Island;
	update: (next: Island) => void;
}) {
	const [remove, confirm] = useState(false);
	const automatic = landscape({ ...draft, style: '' });
	return (
		<form
			className="island-editor"
			onSubmit={(e) => {
				e.preventDefault();
				if (remove) void save({ removeIsland: draft.id });
				else if (draft.title.trim()) void save({ islands: [{ ...draft, title: draft.title.trim() }] });
			}}
		>
			<div className="fw-line">
				<h1>
					{remove
						? 'Delete island?'
						: original
							? 'Edit island'
							: first
								? 'Create your first island'
								: 'New island'}
				</h1>
				{!first && (
					<button className="fw-icon" type="button" aria-label="Close" onClick={cancel}>
						<X />
					</button>
				)}
			</div>
			{remove ? (
				<>
					<p>This permanently deletes {draft.title} and all its tasks and subtasks.</p>
					<div className="fw-line">
						<button type="button" onClick={() => confirm(false)}>
							Cancel
						</button>
						<button className="fw-danger" disabled={busy}>
							Delete island
						</button>
					</div>
				</>
			) : (
				<>
					{first && (
						<p>Give your island a name. Watch the landscape change as you type, then add your tasks.</p>
					)}
					<label>
						Island name
						<input
							autoFocus={!first}
							value={draft.title}
							maxLength={100}
							placeholder="e.g. Trip to Japan"
							required
							onChange={(e) => update({ ...draft, title: e.target.value })}
						/>
					</label>
					<details open={original ? true : undefined}>
						<summary>
							Landscape{' '}
							<span>
								{landscape(draft).name} <ChevronDown />
							</span>
						</summary>
						<label>
							Inspiration
							<input
								value={draft.inspiration ?? ''}
								maxLength={180}
								placeholder="e.g. Pink blossoms, temple, spring"
								onChange={(e) => update({ ...draft, inspiration: e.target.value })}
							/>
						</label>
						<label>
							Scenery
							<select
								value={draft.style ?? ''}
								onChange={(e) => update({ ...draft, style: e.target.value })}
							>
								<option value="">Automatic · {automatic.name}</option>
								{landscapes.map((theme) => (
									<option key={theme.id} value={theme.id}>
										{theme.name}
									</option>
								))}
							</select>
						</label>
					</details>
					<button className="fw-primary" disabled={!draft.title.trim() || busy}>
						{original ? 'Save changes' : 'Create island'} <ArrowRight />
					</button>
					{original && (
						<button type="button" className="fw-delete" onClick={() => confirm(true)}>
							<Trash2 />
							Delete island
						</button>
					)}
				</>
			)}
		</form>
	);
}

export interface Destination {
	islandId: string;
	parentId: string | null;
}

export function DestinationPicker({
	tree,
	destination,
	select,
	exclude,
}: {
	tree: Outline;
	destination: Destination;
	select: (dest: Destination) => void;
	exclude?: Task;
}) {
	const skipped = new Set(exclude ? tree.branch(exclude).map((t) => t.id) : []);
	const choices = tree.groups.flatMap(({ island, all }) => [
		{ value: island.title, islandId: island.id, parentId: null as string | null },
		...all
			.filter((t) => !skipped.has(t.id) && !t.completed)
			.map((t) => ({
				value: [island.title, ...tree.parents(t).map((p) => p.title), t.title].join(' / '),
				islandId: island.id,
				parentId: t.id,
			})),
	]);
	const index = choices.findIndex(
		(c) => c.islandId === destination.islandId && c.parentId === destination.parentId
	);
	return (
		<select
			aria-label="Destination"
			value={index}
			onChange={(e) => select(choices[Number(e.target.value)])}
		>
			{choices.map((c, i) => (
				<option key={i} value={i}>
					{c.value}
				</option>
			))}
		</select>
	);
}

export function TaskEditor({
	task,
	tree,
	cancel,
	save,
	busy,
	split,
}: Common & {
	task: Task;
	tree: Outline;
	split: () => void;
}) {
	const [destination, setDestination] = useState<Destination>(task);
	const [title, setTitle] = useState(task.title);
	const [remove, confirm] = useState(false);
	const branch = tree.branch(task);
	const label = task.folder ? 'folder' : 'task';
	return (
		<form
			className="task-editor"
			onSubmit={(e) => {
				e.preventDefault();
				if (remove) void save({ removeTasks: branch.map((t) => t.id) });
				else if (title.trim())
					void save({
						tasks: moveTask(
							tree,
							{ ...task, title: title.trim() },
							destination.islandId,
							destination.parentId
						),
					});
			}}
		>
			<div className="fw-line">
				<h1>{remove ? 'Delete ' + label + '?' : 'Edit ' + label}</h1>
				<button type="button" className="fw-icon" aria-label="Close" onClick={cancel}>
					<X />
				</button>
			</div>
			{remove ? (
				<>
					<p>
						Delete “{task.title}”{branch.length > 1 ? ' and all its subtasks' : ''}? This can’t be
						undone.
					</p>
					<div className="fw-line">
						<button type="button" onClick={() => confirm(false)}>
							Cancel
						</button>
						<button className="fw-danger" disabled={busy}>
							Delete {label}
						</button>
					</div>
				</>
			) : (
				<>
					<label>
						Name
						<input autoFocus required value={title} onChange={(e) => setTitle(e.target.value)} />
					</label>
					{task.notes && <p>{task.notes}</p>}
					<label>
						Under
						<DestinationPicker
							tree={tree}
							destination={destination}
							select={setDestination}
							exclude={task}
						/>
					</label>
					<button disabled={busy || !title.trim()} className="fw-primary">
						Save changes
					</button>
					<div className="fw-line">
						<button type="button" disabled={busy} onClick={() => confirm(true)} className="fw-delete">
							<Trash2 />
							Delete
						</button>
						<button type="button" disabled={title !== task.title || busy} onClick={split}>
							Add subtask
						</button>
					</div>
				</>
			)}
		</form>
	);
}
