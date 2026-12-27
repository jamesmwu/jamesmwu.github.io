import { useCallback, useEffect, useMemo, useState } from 'react';
import {
	collection,
	deleteDoc,
	doc,
	getDocs,
	onSnapshot,
	setDoc,
	writeBatch,
} from 'firebase/firestore';

import { getFirebaseDb } from '@/lib/firebase';
import { stripUndefined } from '@/lib/stripUndefined';
import type {
	WorldApi,
	WorldConfig,
	WorldConnection,
	WorldData,
	WorldIsland,
	WorldNode,
	WorldSeed,
	WorldUpdate,
} from '@/types/world';
import {
	normalizeConnection,
	normalizeIsland,
	normalizeNode,
	normalizeUpdate,
} from '@/world/normalize';

const EMPTY: WorldData = {
	config: {},
	islands: [],
	nodes: [],
	connections: [],
	updates: [],
};

const WORLD_DOC = ['worlds', 'main'] as const;

export function useFirestoreWorld(enabled: boolean): WorldApi {
	const [data, setData] = useState<WorldData>(EMPTY);
	const [loading, setLoading] = useState(enabled);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		if (!enabled) {
			setData(EMPTY);
			setLoading(false);
			return;
		}

		const db = getFirebaseDb();
		if (!db) {
			setError('Firestore is not configured.');
			setLoading(false);
			return;
		}

		setLoading(true);
		const unsubscribers = [
			onSnapshot(
				doc(db, ...WORLD_DOC),
				(snap) => {
					const raw = snap.data() ?? {};
					setData((prev) => ({
						...prev,
						config: {
							title: typeof raw.title === 'string' ? raw.title : undefined,
							webhookUrl:
								typeof raw.webhookUrl === 'string' ? raw.webhookUrl : undefined,
						},
					}));
					setLoading(false);
				},
				(err) => {
					setError(err.message);
					setLoading(false);
				}
			),
			onSnapshot(collection(db, ...WORLD_DOC, 'islands'), (snap) => {
				const islands = snap.docs
					.map((item) => normalizeIsland(item.id, item.data()))
					.filter((item): item is WorldIsland => item !== null)
					.sort((a, b) => a.order - b.order);
				setData((prev) => ({ ...prev, islands }));
				setLoading(false);
			}),
			onSnapshot(collection(db, ...WORLD_DOC, 'nodes'), (snap) => {
				const nodes = snap.docs
					.map((item) => normalizeNode(item.id, item.data()))
					.filter((item): item is WorldNode => item !== null);
				setData((prev) => ({ ...prev, nodes }));
			}),
			onSnapshot(collection(db, ...WORLD_DOC, 'connections'), (snap) => {
				const connections = snap.docs
					.map((item) => normalizeConnection(item.id, item.data()))
					.filter((item): item is WorldConnection => item !== null);
				setData((prev) => ({ ...prev, connections }));
			}),
			onSnapshot(collection(db, ...WORLD_DOC, 'updates'), (snap) => {
				const updates = snap.docs
					.map((item) => normalizeUpdate(item.id, item.data()))
					.filter((item): item is WorldUpdate => item !== null)
					.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
				setData((prev) => ({ ...prev, updates }));
			}),
		];

		return () => {
			unsubscribers.forEach((unsubscribe) => unsubscribe());
		};
	}, [enabled]);

	const saveConfig = useCallback(async (config: WorldConfig) => {
		const db = getFirebaseDb();
		if (!db) throw new Error('Firestore is not configured.');
		await setDoc(doc(db, ...WORLD_DOC), stripUndefined(config), { merge: true });
	}, []);

	const saveIsland = useCallback(async (island: WorldIsland) => {
		const db = getFirebaseDb();
		if (!db) throw new Error('Firestore is not configured.');
		const { id, ...rest } = island;
		await setDoc(doc(db, ...WORLD_DOC, 'islands', id), stripUndefined(rest), { merge: true });
	}, []);

	const deleteIsland = useCallback(async (id: string) => {
		const db = getFirebaseDb();
		if (!db) throw new Error('Firestore is not configured.');
		const batch = writeBatch(db);
		batch.delete(doc(db, ...WORLD_DOC, 'islands', id));
		const [nodes, connections, updates] = await Promise.all([
			getDocs(collection(db, ...WORLD_DOC, 'nodes')),
			getDocs(collection(db, ...WORLD_DOC, 'connections')),
			getDocs(collection(db, ...WORLD_DOC, 'updates')),
		]);
		nodes.docs.forEach((item) => {
			if (item.data().islandId === id) batch.delete(item.ref);
		});
		connections.docs.forEach((item) => {
			const row = item.data();
			if (row.fromIslandId === id || row.toIslandId === id) batch.delete(item.ref);
		});
		updates.docs.forEach((item) => {
			if (item.data().islandId === id) batch.delete(item.ref);
		});
		await batch.commit();
	}, []);

	const saveNode = useCallback(async (node: WorldNode) => {
		const db = getFirebaseDb();
		if (!db) throw new Error('Firestore is not configured.');
		const { id, ...rest } = node;
		await setDoc(doc(db, ...WORLD_DOC, 'nodes', id), stripUndefined(rest), { merge: true });
	}, []);

	const deleteNode = useCallback(async (id: string) => {
		const db = getFirebaseDb();
		if (!db) throw new Error('Firestore is not configured.');
		await deleteDoc(doc(db, ...WORLD_DOC, 'nodes', id));
	}, []);

	const saveConnection = useCallback(async (connection: WorldConnection) => {
		const db = getFirebaseDb();
		if (!db) throw new Error('Firestore is not configured.');
		const { id, ...rest } = connection;
		await setDoc(doc(db, ...WORLD_DOC, 'connections', id), stripUndefined(rest), {
			merge: true,
		});
	}, []);

	const deleteConnection = useCallback(async (id: string) => {
		const db = getFirebaseDb();
		if (!db) throw new Error('Firestore is not configured.');
		await deleteDoc(doc(db, ...WORLD_DOC, 'connections', id));
	}, []);

	const saveUpdate = useCallback(async (update: WorldUpdate) => {
		const db = getFirebaseDb();
		if (!db) throw new Error('Firestore is not configured.');
		const { id, ...rest } = update;
		await setDoc(doc(db, ...WORLD_DOC, 'updates', id), stripUndefined(rest), { merge: true });
	}, []);

	const importSeed = useCallback(async (seed: WorldSeed) => {
		const db = getFirebaseDb();
		if (!db) throw new Error('Firestore is not configured.');
		const batch = writeBatch(db);
		batch.set(doc(db, ...WORLD_DOC), stripUndefined(seed.config ?? {}), { merge: true });
		seed.islands.forEach((island) => {
			const { id, ...rest } = island;
			batch.set(doc(db, ...WORLD_DOC, 'islands', id), stripUndefined(rest));
		});
		seed.nodes.forEach((node) => {
			const { id, ...rest } = node;
			batch.set(doc(db, ...WORLD_DOC, 'nodes', id), stripUndefined(rest));
		});
		seed.connections.forEach((connection) => {
			const { id, ...rest } = connection;
			batch.set(doc(db, ...WORLD_DOC, 'connections', id), stripUndefined(rest));
		});
		(seed.updates ?? []).forEach((update) => {
			const { id, ...rest } = update;
			batch.set(doc(db, ...WORLD_DOC, 'updates', id), stripUndefined(rest));
		});
		await batch.commit();
	}, []);

	return useMemo(
		() => ({
			data,
			loading,
			empty: !loading && data.islands.length === 0,
			error,
			saveConfig,
			saveIsland,
			deleteIsland,
			saveNode,
			deleteNode,
			saveConnection,
			deleteConnection,
			saveUpdate,
			importSeed,
		}),
		[
			data,
			loading,
			error,
			saveConfig,
			saveIsland,
			deleteIsland,
			saveNode,
			deleteNode,
			saveConnection,
			deleteConnection,
			saveUpdate,
			importSeed,
		]
	);
}
