import { useMemo, useState } from 'react';

import { createId } from '@/lib/ids';
import type {
	InspectorTarget,
	NodeProgress,
	PriorityItem,
	WorldApi,
	WorldConnection,
	WorldNode,
} from '@/types/world';

interface InspectorDrawerProps {
	api: WorldApi;
	target: InspectorTarget;
	onClose: () => void;
	onCelebrate: () => void;
}

function ProgressBlock({ progress }: { progress: NodeProgress }) {
	if (progress.kind === 'countdown' && progress.date) {
		const days = Math.ceil(
			(new Date(progress.date).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
		);
		return (
			<div className="progress-pill">
				<span>{progress.label ?? 'Countdown'}</span>
				<strong>{days >= 0 ? `${days}d` : 'due'}</strong>
			</div>
		);
	}

	const current = progress.current ?? 0;
	const target = progress.target ?? 1;
	const pct = Math.max(0, Math.min(100, (current / Math.max(target, 1)) * 100));

	return (
		<div className="progress-block">
			<div className="progress-meta">
				<span>{progress.label ?? 'Progress'}</span>
				<strong>
					{current}/{target}
					{progress.unit ? ` ${progress.unit}` : ''}
				</strong>
			</div>
			{progress.kind === 'bar' && (
				<div className="progress-track">
					<div className="progress-fill" style={{ width: `${pct}%` }} />
				</div>
			)}
		</div>
	);
}

function PriorityList({
	node,
	onChange,
	onCelebrate,
}: {
	node: WorldNode;
	onChange: (priorities: PriorityItem[]) => void;
	onCelebrate: () => void;
}) {
	const [draft, setDraft] = useState('');
	const open = [...node.priorities.filter((item) => !item.completed)].sort(
		(a, b) => Number(b.pinned) - Number(a.pinned)
	);

	return (
		<section>
			<h3>Focus / open loops</h3>
			<ul className="priority-list">
				{open.map((item) => (
					<li key={item.id}>
						<button
							type="button"
							className="check"
							onClick={() => {
								onChange(
									node.priorities.map((row) =>
										row.id === item.id ? { ...row, completed: true } : row
									)
								);
								onCelebrate();
							}}
						>
							○
						</button>
						<span>{item.text}</span>
						<button
							type="button"
							className={item.pinned ? 'star on' : 'star'}
							onClick={() =>
								onChange(
									node.priorities.map((row) =>
										row.id === item.id ? { ...row, pinned: !row.pinned } : row
									)
								)
							}
						>
							★
						</button>
					</li>
				))}
			</ul>
			<form
				className="inline-add"
				onSubmit={(event) => {
					event.preventDefault();
					const text = draft.trim();
					if (!text) return;
					onChange([
						...node.priorities,
						{ id: createId('priority'), text, pinned: true, completed: false },
					]);
					setDraft('');
				}}
			>
				<input
					value={draft}
					onChange={(event) => setDraft(event.target.value)}
					placeholder="Add a priority"
				/>
				<button type="submit">Add</button>
			</form>
		</section>
	);
}

export function InspectorDrawer({
	api,
	target,
	onClose,
	onCelebrate,
}: InspectorDrawerProps) {
	const island = useMemo(() => {
		if (!target || target.kind === 'connection') return null;
		return api.data.islands.find((item) => item.id === target.islandId) ?? null;
	}, [api.data.islands, target]);

	const node = useMemo(() => {
		if (!target || target.kind !== 'node') return null;
		return api.data.nodes.find((item) => item.id === target.nodeId) ?? null;
	}, [api.data.nodes, target]);

	const connection = useMemo(() => {
		if (!target || target.kind !== 'connection') return null;
		return api.data.connections.find((item) => item.id === target.connectionId) ?? null;
	}, [api.data.connections, target]);

	const islandNodes = island
		? api.data.nodes.filter((item) => item.islandId === island.id)
		: [];

	if (!target) return null;

	return (
		<aside className="inspector">
			<button type="button" className="inspector-close" onClick={onClose}>
				Close
			</button>

			{connection && (
				<ConnectionEditor
					connection={connection}
					onSave={(next) => void api.saveConnection(next)}
					onDelete={() => {
						void api.deleteConnection(connection.id);
						onClose();
					}}
				/>
			)}

			{island && !node && !connection && (
				<>
					<p className="eyebrow">{island.biome} island</p>
					<h2>{island.title}</h2>
					<label className="field">
						Title
						<input
							defaultValue={island.title}
							onBlur={(event) =>
								void api.saveIsland({ ...island, title: event.target.value.trim() || island.title })
							}
						/>
					</label>
					<label className="field">
						Biome
						<select
							value={island.biome}
							onChange={(event) => void api.saveIsland({ ...island, biome: event.target.value })}
						>
							<option value="studio">studio</option>
							<option value="garden">garden</option>
							<option value="peak">peak</option>
							<option value="harbor">harbor</option>
						</select>
					</label>
					<label className="field">
						Color
						<input
							type="color"
							value={island.color}
							onChange={(event) => void api.saveIsland({ ...island, color: event.target.value })}
						/>
					</label>

					<section>
						<h3>Landmarks</h3>
						<ul className="simple-list">
							{islandNodes.map((item) => (
								<li key={item.id}>{item.title}</li>
							))}
						</ul>
						<button
							type="button"
							className="world-btn ghost"
							onClick={() =>
								void api.saveNode({
									id: createId('node'),
									islandId: island.id,
									title: 'New landmark',
									landmarkType: 'crystal',
									priorities: [],
								})
							}
						>
							Add landmark
						</button>
					</section>

					<section>
						<h3>Cross-domain connections</h3>
						<ul className="simple-list">
							{api.data.connections
								.filter(
									(item) =>
										item.fromIslandId === island.id || item.toIslandId === island.id
								)
								.map((item) => (
									<li key={item.id}>{item.label}</li>
								))}
						</ul>
						<button
							type="button"
							className="world-btn ghost"
							onClick={() => {
								const other = api.data.islands.find((item) => item.id !== island.id);
								if (!other) return;
								void api.saveConnection({
									id: createId('connection'),
									fromIslandId: island.id,
									toIslandId: other.id,
									label: 'New connection',
								});
							}}
						>
							Add connection
						</button>
					</section>

					<button
						type="button"
						className="world-btn danger"
						onClick={() => {
							void api.deleteIsland(island.id);
							onClose();
						}}
					>
						Delete island
					</button>
				</>
			)}

			{node && (
				<>
					<p className="eyebrow">{island?.title ?? 'Landmark'}</p>
					<h2>{node.title}</h2>
					<label className="field">
						Title
						<input
							defaultValue={node.title}
							onBlur={(event) =>
								void api.saveNode({ ...node, title: event.target.value.trim() || node.title })
							}
						/>
					</label>
					<label className="field">
						Landmark type
						<select
							value={node.landmarkType}
							onChange={(event) =>
								void api.saveNode({ ...node, landmarkType: event.target.value })
							}
						>
							{[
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
							].map((type) => (
								<option key={type} value={type}>
									{type}
								</option>
							))}
						</select>
					</label>
					<label className="field">
						Notes
						<textarea
							defaultValue={node.notes ?? ''}
							onBlur={(event) => void api.saveNode({ ...node, notes: event.target.value })}
						/>
					</label>
					{node.progress && <ProgressBlock progress={node.progress} />}
					<PriorityList
						node={node}
						onCelebrate={onCelebrate}
						onChange={(priorities) => void api.saveNode({ ...node, priorities })}
					/>
					<button
						type="button"
						className="world-btn ghost"
						onClick={() =>
							void api.saveNode({
								...node,
								progress: node.progress
									? null
									: { kind: 'bar', label: 'Progress', current: 0, target: 1 },
							})
						}
					>
						{node.progress ? 'Remove progress' : 'Add optional progress'}
					</button>
					<button
						type="button"
						className="world-btn danger"
						onClick={() => {
							void api.deleteNode(node.id);
							onClose();
						}}
					>
						Delete landmark
					</button>
				</>
			)}
		</aside>
	);
}

function ConnectionEditor({
	connection,
	onSave,
	onDelete,
}: {
	connection: WorldConnection;
	onSave: (connection: WorldConnection) => void;
	onDelete: () => void;
}) {
	return (
		<>
			<p className="eyebrow">Cross-domain connection</p>
			<h2>{connection.label}</h2>
			<label className="field">
				Label
				<input
					defaultValue={connection.label}
					onBlur={(event) =>
						onSave({ ...connection, label: event.target.value.trim() || connection.label })
					}
				/>
			</label>
			<button type="button" className="world-btn danger" onClick={onDelete}>
				Delete connection
			</button>
		</>
	);
}
