import { useEffect, useState } from 'react';
import {
	collection,
	doc,
	deleteDoc,
	getFirestore,
	onSnapshot,
	setDoc,
} from 'firebase/firestore';
import type { Item } from './model';

export function useBook<T extends Item>(
	uid: string,
	section: 'recipes' | 'workouts' | 'goals' | 'daily',
) {
	// Reuse the deployed owner-only rules and the previous collection paths.
	const [ref] = useState(() =>
		collection(getFirestore(), 'worlds', uid, section),
	);
	const [items, setItems] = useState<T[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');
	const [busy, setBusy] = useState(false);
	useEffect(
		() =>
			onSnapshot(
				ref,
				(snapshot) => {
					setItems(
						snapshot.docs
							.map((d) => ({ ...d.data(), id: d.id }) as T)
							.sort((a, b) => b.created - a.created),
					);
					setLoading(false);
				},
				() =>
					setError(
						'Unable to load your ' + section + '. Refresh to try again.',
					),
			),
		[ref, section],
	);

	function create(): Item {
		return { id: doc(ref).id, created: Date.now(), title: '' };
	}
	async function save(item: T, remove = false) {
		if (busy) return false;
		setBusy(true);
		setError('');
		try {
			const target = doc(ref, item.id);
			if (remove) await deleteDoc(target);
			else await setDoc(target, { ...item, title: item.title.trim() });
			return true;
		} catch {
			setError('Couldn’t save your changes. Please try again.');
			return false;
		} finally {
			setBusy(false);
		}
	}
	return {
		items,
		create,
		save,
		loading,
		busy,
		error,
		clearError: () => setError(''),
	};
}
