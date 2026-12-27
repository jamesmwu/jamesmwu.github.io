import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
	onAuthStateChanged,
	signInWithPopup,
	signOut,
	type User,
} from 'firebase/auth';

import { AuthContext } from '@/auth/context';
import { isAllowedEmail } from '@/constants/allowedEmails';
import {
	ensureAuthPersistence,
	getFirebaseAuth,
	googleProvider,
	isFirebaseConfigured,
} from '@/lib/firebase';

export function AuthProvider({ children }: { children: ReactNode }) {
	const configured = isFirebaseConfigured();
	const [ready, setReady] = useState(!configured);
	const [user, setUser] = useState<User | null>(null);
	const [message, setMessage] = useState<string | null>(null);

	useEffect(() => {
		if (!configured) {
			setReady(true);
			return;
		}

		const auth = getFirebaseAuth();
		if (!auth) {
			setReady(true);
			return;
		}

		let cancelled = false;
		let unsubscribe: (() => void) | undefined;

		void ensureAuthPersistence().then(() => {
			if (cancelled) return;
			unsubscribe = onAuthStateChanged(auth, (nextUser) => {
				void (async () => {
					if (!nextUser) {
						setUser(null);
						setReady(true);
						return;
					}

					if (!isAllowedEmail(nextUser.email)) {
						await signOut(auth);
						setUser(null);
						setMessage('That Google account is not allowed here.');
						setReady(true);
						return;
					}

					setUser(nextUser);
					setReady(true);
				})();
			});
		});

		return () => {
			cancelled = true;
			unsubscribe?.();
		};
	}, [configured]);

	const signIn = useCallback(async () => {
		if (!configured) {
			setMessage('Sign-in will be available once Firebase is configured.');
			return;
		}
		const auth = getFirebaseAuth();
		if (!auth) {
			setMessage('Sign-in is unavailable right now.');
			return;
		}
		try {
			await ensureAuthPersistence();
			const result = await signInWithPopup(auth, googleProvider);
			if (!isAllowedEmail(result.user.email)) {
				await signOut(auth);
				setUser(null);
				setMessage('That Google account is not allowed here.');
			}
		} catch (error) {
			const code =
				typeof error === 'object' && error && 'code' in error
					? String((error as { code: string }).code)
					: '';
			if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
				return;
			}
			setMessage('Could not complete Google sign-in.');
		}
	}, [configured]);

	const signOutOwner = useCallback(async () => {
		const auth = getFirebaseAuth();
		if (auth) await signOut(auth);
		setUser(null);
	}, []);

	const value = useMemo(
		() => ({
			ready,
			user,
			isOwner: Boolean(user && isAllowedEmail(user.email)),
			configured,
			message,
			clearMessage: () => setMessage(null),
			signIn,
			signOutOwner,
		}),
		[ready, user, configured, message, signIn, signOutOwner]
	);

	return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
