import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
	browserLocalPersistence,
	getAuth,
	GoogleAuthProvider,
	setPersistence,
	type Auth,
} from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

import { firebaseConfig, isFirebaseConfigured } from '@/constants/firebaseConfig';

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let persistenceReady: Promise<void> | null = null;

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

function ensureApp(): FirebaseApp | null {
	if (!isFirebaseConfigured()) return null;
	if (!app) {
		app = initializeApp(firebaseConfig);
	}
	return app;
}

export function getFirebaseAuth(): Auth | null {
	const firebaseApp = ensureApp();
	if (!firebaseApp) return null;
	if (!auth) {
		auth = getAuth(firebaseApp);
		persistenceReady = setPersistence(auth, browserLocalPersistence);
	}
	return auth;
}

export function getFirebaseDb(): Firestore | null {
	const firebaseApp = ensureApp();
	if (!firebaseApp) return null;
	if (!db) {
		getFirebaseAuth();
		db = getFirestore(firebaseApp);
	}
	return db;
}

export async function ensureAuthPersistence(): Promise<void> {
	getFirebaseAuth();
	if (persistenceReady) {
		await persistenceReady;
	}
}

export { isFirebaseConfigured };
