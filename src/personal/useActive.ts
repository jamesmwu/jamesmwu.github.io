import { useEffect, useState } from 'react';
import { newWorkout, type Workout } from './training';
import type { Session } from './model';

function read(key: string) {
	try {
		const value = localStorage.getItem(key);
		if (!value) return;
		const draft = JSON.parse(value) as Workout;
		if (draft?.session?.id && Array.isArray(draft.groups)) return draft;
	} catch {
		/* Storage can be unavailable in private browsing. */
	}
}

// Save on the input event. A mobile browser can suspend the page before a
// debounce or a network request finishes. Only completed sessions go online.
export function useActive(uid: string) {
	const key = 'active-workout:v1:' + uid;
	const [draft, setDraft] = useState(() => read(key));
	const [durable, setDurable] = useState(true);
	useEffect(() => {
		function sync(event: StorageEvent) {
			if (event.key === key) setDraft(read(key));
		}
		window.addEventListener('storage', sync);
		return () => window.removeEventListener('storage', sync);
	}, [key]);
	function update(value?: Workout) {
		setDraft(value);
		try {
			if (value) localStorage.setItem(key, JSON.stringify(value));
			else localStorage.removeItem(key);
			setDurable(true);
		} catch {
			setDurable(false);
		}
	}
	function start(template?: Session, date?: string, unit?: string) {
		if (!draft) update(newWorkout(crypto.randomUUID(), template, date, unit));
		location.hash = 'fitness/live';
	}
	return { draft, durable, start, update };
}
export type Active = ReturnType<typeof useActive>;
