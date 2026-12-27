import { useEffect, useState } from 'react';
import { collection, deleteField, doc, onSnapshot, writeBatch } from 'firebase/firestore';

import { getFirebaseDb } from '@/lib/firebase';
import { stripUndefined } from '@/lib/stripUndefined';
import type { WorldApi, WorldData } from '@/types/world';
import { normalizeConnection, normalizeIsland, normalizeNode, normalizeUpdate } from './normalize';
import { withoutTarget } from './worldModel';

const EMPTY: WorldData = { config: {}, islands: [], nodes: [], connections: [], updates: [] };
const WORLD_DOC = ['worlds', 'main'] as const;
const collections = ['islands', 'nodes', 'connections', 'updates'] as const;

function database() {
	const db = getFirebaseDb();
	if (!db) throw new Error('Firestore is not configured.');
	return db;
}

export function useFirestoreWorld(enabled: boolean): WorldApi {
	const [data, setData] = useState<WorldData>(EMPTY);
	const [loading, setLoading] = useState(enabled);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		setData(EMPTY);
		setError(null);
		setLoading(enabled);
		if (!enabled) return;
		const db = getFirebaseDb();
		if (!db) {
			setError('Firestore is not configured.');
			setLoading(false);
			return;
		}

		// Never offer the starter template while a collection is still loading.
		const pending = new Set<keyof WorldData>(['config', ...collections]);
		function receive(changes: Partial<WorldData>) {
			setData((prev) => ({ ...prev, ...changes }));
			for (const key of pending) if (key in changes) pending.delete(key);
			if (!pending.size) setLoading(false);
		}
		function fail(err: Error) {
			setError(err.message);
			setLoading(false);
		}
		const unsubscribers = [
			onSnapshot(
				doc(db, ...WORLD_DOC),
				(snap) => {
					const raw = snap.data() ?? {};
					receive({
						config: {
							title: typeof raw.title === 'string' ? raw.title : undefined,
							webhookUrl: typeof raw.webhookUrl === 'string' ? raw.webhookUrl : undefined,
						},
					});
				},
				fail
			),
			onSnapshot(
				collection(db, ...WORLD_DOC, 'islands'),
				(snap) => {
					receive({
						islands: snap.docs
							.map((item) => normalizeIsland(item.id, item.data()))
							.filter((item) => item !== null)
							.sort((a, b) => a.order - b.order),
					});
				},
				fail
			),
			onSnapshot(
				collection(db, ...WORLD_DOC, 'nodes'),
				(snap) => {
					receive({
						nodes: snap.docs
							.map((item) => normalizeNode(item.id, item.data()))
							.filter((item) => item !== null),
					});
				},
				fail
			),
			onSnapshot(
				collection(db, ...WORLD_DOC, 'connections'),
				(snap) => {
					receive({
						connections: snap.docs
							.map((item) => normalizeConnection(item.id, item.data()))
							.filter((item) => item !== null),
					});
				},
				fail
			),
			onSnapshot(
				collection(db, ...WORLD_DOC, 'updates'),
				(snap) => {
					receive({
						updates: snap.docs
							.map((item) => normalizeUpdate(item.id, item.data()))
							.filter((item) => item !== null)
							.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
					});
				},
				fail
			),
		];
		return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
	}, [enabled]);

	return {
		data,
		loading,
		empty: !loading && !data.islands.length,
		error,
		async save(changes) {
			const db = database();
			const batch = writeBatch(db);
			if (changes.config)
				batch.set(doc(db, ...WORLD_DOC), stripUndefined(changes.config), { merge: true });
			for (const key of collections) {
				changes[key]?.forEach(({ id, ...fields }) => {
					const ref = doc(db, ...WORLD_DOC, key, id);
					// Clear obsolete endpoints without replacing unrelated fields from external updates.
					const values = stripUndefined(fields);
					if (key === 'connections') {
						if (!('fromNodeId' in values)) Object.assign(values, { fromNodeId: deleteField() });
						if (!('toNodeId' in values)) Object.assign(values, { toNodeId: deleteField() });
					}
					batch.set(ref, values, { merge: true });
				});
			}
			await batch.commit();
		},
		async remove(target) {
			const db = database();
			const batch = writeBatch(db);
			const next = withoutTarget(data, target);
			for (const key of collections) {
				const keep = new Set(next[key].map((row) => row.id));
				for (const row of data[key]) {
					if (!keep.has(row.id)) batch.delete(doc(db, ...WORLD_DOC, key, row.id));
				}
			}
			await batch.commit();
		},
	};
}
