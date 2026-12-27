import { useCallback, useEffect, useMemo, useState } from 'react';

import { ConfettiBurst } from '@/components/world/ConfettiBurst';
import { InspectorDrawer } from '@/components/world/InspectorDrawer';
import { SeedImport } from '@/components/world/SeedImport';
import { Toast } from '@/components/world/Toast';
import { GROKBOT_AGENT_URL, WORLD_CONTEXT_HOST } from '@/constants/grokbot';
import type { InspectorTarget, WorldApi, WorldUpdate } from '@/types/world';
import { priorityCount } from '@/world/layout';
import { WorldCanvas } from '@/world/WorldCanvas';
import type { SceneHit } from '@/world/WorldScene';

interface WorldAppProps {
	api: WorldApi;
	demo?: boolean;
	onOpenPublicSite: () => void;
}

export function WorldApp({ api, demo = false, onOpenPublicSite }: WorldAppProps) {
	const islands = useMemo(
		() => [...api.data.islands].sort((a, b) => a.order - b.order),
		[api.data.islands]
	);
	const [focusedIslandId, setFocusedIslandId] = useState<string | null>(null);
	const [inspector, setInspector] = useState<InspectorTarget>(null);
	const [inboxOpen, setInboxOpen] = useState(false);
	const [prompt, setPrompt] = useState('');
	const [toast, setToast] = useState<string | null>(null);
	const [celebrate, setCelebrate] = useState(false);

	const focusedIsland = islands.find((island) => island.id === focusedIslandId) ?? null;
	const focusedNode =
		inspector?.kind === 'node'
			? api.data.nodes.find((node) => node.id === inspector.nodeId) ?? null
			: null;

	const unread = api.data.updates.filter((update) => !update.dismissed);

	const showToast = useCallback((message: string) => {
		setToast(message);
		window.setTimeout(() => setToast(null), 2800);
	}, []);

	const focusIsland = useCallback((islandId: string | null) => {
		setFocusedIslandId(islandId);
		if (islandId) setInspector({ kind: 'island', islandId });
		else setInspector(null);
	}, []);

	const handleSelect = useCallback(
		(hit: SceneHit | null) => {
			if (!hit) {
				if (focusedIslandId) return;
				setInspector(null);
				return;
			}
			if (hit.kind === 'island') {
				focusIsland(hit.id);
				return;
			}
			if (hit.kind === 'node') {
				setFocusedIslandId(hit.islandId);
				setInspector({ kind: 'node', islandId: hit.islandId, nodeId: hit.id });
				return;
			}
			setInspector({ kind: 'connection', connectionId: hit.id });
		},
		[focusIsland, focusedIslandId]
	);

	useEffect(() => {
		const onKey = (event: KeyboardEvent) => {
			if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
				return;
			}
			if (event.key === 'Escape') {
				focusIsland(null);
				return;
			}
			const index = Number(event.key) - 1;
			if (index >= 0 && index < islands.length && index < 4) {
				focusIsland(islands[index].id);
			}
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	}, [focusIsland, islands]);

	const labelState = useMemo(() => {
		const priorityCounts: Record<string, number> = {};
		const unreadIslands: Record<string, boolean> = {};
		const islandTitles: Record<string, string> = {};
		const nodeTitles: Record<string, string> = {};
		const connectionLabels: Record<string, string> = {};
		islands.forEach((island) => {
			islandTitles[island.id] = island.title;
			priorityCounts[island.id] = priorityCount(api.data.nodes, island.id);
			unreadIslands[island.id] = unread.some((update) => update.islandId === island.id);
		});
		api.data.nodes.forEach((node) => {
			nodeTitles[node.id] = node.title;
		});
		api.data.connections.forEach((connection) => {
			connectionLabels[connection.id] = connection.label;
		});
		return { priorityCounts, unreadIslands, islandTitles, nodeTitles, connectionLabels };
	}, [api.data.connections, api.data.nodes, islands, unread]);

	const contextTag = focusedNode
		? `[${WORLD_CONTEXT_HOST} · ${focusedIsland?.title ?? 'Island'} · ${focusedNode.title}]`
		: focusedIsland
			? `[${WORLD_CONTEXT_HOST} · ${focusedIsland.title}]`
			: `[${WORLD_CONTEXT_HOST} · Overview]`;

	const sendPrompt = async (alsoWebhook: boolean) => {
		const text = prompt.trim();
		if (!text) return;
		const full = `${contextTag} ${text}`;
		try {
			await navigator.clipboard.writeText(full);
		} catch {
			showToast('Could not copy the prompt.');
			return;
		}
		window.location.href = GROKBOT_AGENT_URL;
		showToast('Copied prompt & opened Grok Bot — press Cmd+V to send');
		if (alsoWebhook && api.data.config.webhookUrl) {
			try {
				await fetch(api.data.config.webhookUrl, {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ prompt: full, context: contextTag }),
				});
			} catch {
				showToast('Copied prompt, but the webhook request failed.');
			}
		}
		setPrompt('');
	};

	const promoteUpdate = async (update: WorldUpdate) => {
		const node =
			api.data.nodes.find((item) => item.id === update.nodeId) ??
			api.data.nodes.find((item) => item.islandId === update.islandId);
		if (node) {
			await api.saveNode({
				...node,
				priorities: [
					...node.priorities,
					{
						id: `priority_${update.id}`,
						text: update.title,
						pinned: true,
						completed: false,
					},
				],
			});
		}
		await api.saveUpdate({ ...update, dismissed: true });
	};

	if (api.loading) {
		return <div className="world-shell world-loading">Loading world…</div>;
	}

	return (
		<div className="world-shell">
			<WorldCanvas
				data={api.data}
				focusedIslandId={focusedIslandId}
				onHover={() => undefined}
				onSelect={handleSelect}
				labelState={labelState}
			/>

			<header className="world-hud-top">
				<div className="world-brand">
					<strong>{api.data.config.title ?? 'World'}</strong>
					<span>{focusedIsland ? focusedIsland.title : 'Overview'}</span>
					{demo && <em>demo</em>}
				</div>
				<div className="world-hud-actions">
					<button
						type="button"
						className="world-btn ghost"
						onClick={() => {
							setInboxOpen((open) => !open);
							setInspector(null);
						}}
					>
						Inbox {unread.length > 0 ? unread.length : ''}
					</button>
					<button type="button" className="world-btn" onClick={onOpenPublicSite}>
						Public Site
					</button>
				</div>
			</header>

			{focusedIslandId && (
				<button type="button" className="world-back" onClick={() => focusIsland(null)}>
					Overview
				</button>
			)}

			{inboxOpen && (
				<div className="world-inbox">
					<h3>Beacons</h3>
					{unread.length === 0 && <p>No unread updates.</p>}
					{unread.map((update) => (
						<article key={update.id}>
							<strong>{update.title}</strong>
							<p>{update.body}</p>
							<div>
								<button
									type="button"
									onClick={() => void api.saveUpdate({ ...update, dismissed: true })}
								>
									Dismiss
								</button>
								<button type="button" onClick={() => void promoteUpdate(update)}>
									Promote
								</button>
							</div>
						</article>
					))}
				</div>
			)}

			<InspectorDrawer
				api={api}
				target={inspector}
				onCelebrate={() => {
					setCelebrate(true);
					window.setTimeout(() => setCelebrate(false), 900);
				}}
				onClose={() => setInspector(null)}
			/>
			<ConfettiBurst active={celebrate} />

			{api.empty && !demo && <SeedImport onImport={api.importSeed} />}

			<footer className="world-hud-bottom">
				<div className="ask-bar">
					<span className="ask-tag">{contextTag}</span>
					<input
						value={prompt}
						onChange={(event) => setPrompt(event.target.value)}
						placeholder="Ask Grokbot"
						onKeyDown={(event) => {
							if (event.key === 'Enter') void sendPrompt(false);
						}}
					/>
					<button type="button" className="world-btn" onClick={() => void sendPrompt(false)}>
						Send
					</button>
					{api.data.config.webhookUrl && (
						<button
							type="button"
							className="world-btn ghost"
							onClick={() => void sendPrompt(true)}
						>
							Webhook
						</button>
					)}
				</div>
			</footer>

			{api.error && <div className="world-error">{api.error}</div>}
			<Toast message={toast} />
		</div>
	);
}
