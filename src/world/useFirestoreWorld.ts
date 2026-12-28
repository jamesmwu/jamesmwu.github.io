import { useEffect, useState } from 'react';
import { collection, doc, onSnapshot, writeBatch } from 'firebase/firestore';

import { getFirebaseDb } from '@/lib/firebase';
import { stripUndefined } from '@/lib/stripUndefined';
import type { WorldApi } from '@/types/world';
import { readBranch, readIsland, writeBranch } from './normalize';
import { applyChanges, emptyWorld, outline } from './worldModel';

const WORLD = ['worlds', 'main'] as const;

export function useFirestoreWorld(enabled: boolean): WorldApi {
	const [data, setData] = useState(emptyWorld);
	const [loading, setLoading] = useState(enabled);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		setData(emptyWorld);
		setError(null);
		setLoading(enabled);
		if (!enabled) return;
		const db = getFirebaseDb();
		if (!db) {
			setError('Firestore is not configured.');
			setLoading(false);
			return;
		}

		const pending = new Set(['islands', 'nodes']);
		function ready(name: string) {
			pending.delete(name);
			if (!pending.size) setLoading(false);
		}
		function fail(err: Error) {
			setError(err.message);
			setLoading(false);
		}
		const unsubscribers = [
			onSnapshot(
				collection(db, ...WORLD, 'islands'),
				(snap) => {
					const islands = snap.docs
						.map((row) => readIsland(row.id, row.data()))
						.sort((a, b) => a.order - b.order);
					setData((prev) => ({ ...prev, islands }));
					ready('islands');
				},
				fail
			),
			onSnapshot(
				collection(db, ...WORLD, 'nodes'),
				(snap) => {
					const tasks = snap.docs.flatMap((row) => readBranch(row.id, row.data()));
					setData((prev) => ({ ...prev, tasks }));
					ready('nodes');
				},
				fail
			),
		];
		return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
	}, [enabled]);

	return {
		data,
		loading,
		error,
		async save(changes) {
			const db = getFirebaseDb();
			if (!db) throw new Error('Firestore is not configured.');
			const batch = writeBatch(db);
			for (const { id, ...fields } of changes.islands ?? []) {
				batch.set(doc(db, ...WORLD, 'islands', id), stripUndefined(fields), { merge: true });
			}
			if (changes.removeIsland) batch.delete(doc(db, ...WORLD, 'islands', changes.removeIsland));

			// Moves can affect two roots. Commit both together and leave unrelated documents untouched.
			const before = outline(data);
			const after = outline(applyChanges(data, changes));
			const changed = new Set([
				...(changes.removeTasks ?? []),
				...(changes.tasks ?? []).map((t) => t.id),
			]);
			const roots = new Set<string>();
			for (const tree of [before, after]) {
				for (const id of changed) {
					const task = tree.byId.get(id);
					if (task) roots.add((tree.parents(task)[0] ?? task).id);
				}
			}
			if (changes.removeIsland) {
				for (const task of data.tasks)
					if (task.islandId === changes.removeIsland && !task.parentId) roots.add(task.id);
			}
			for (const id of roots) {
				const ref = doc(db, ...WORLD, 'nodes', id);
				const root = after.byId.get(id);
				if (root && !root.parentId) batch.set(ref, writeBranch(after.branch(root)), { merge: true });
				else batch.delete(ref);
			}
			await batch.commit();
		},
	};
}
