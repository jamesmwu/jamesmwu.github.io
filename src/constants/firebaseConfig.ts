/**
 * Firebase web app config for the wujames-world project.
 * This is public client config. Private world data stays in Firestore,
 * locked behind Auth security rules.
 */
export const firebaseConfig = {
	apiKey: 'AIzaSyAX1iap97eQi9zpI9f-pDkqW6ZeRn9Df8o',
	authDomain: 'wujames-world.firebaseapp.com',
	projectId: 'wujames-world',
	storageBucket: 'wujames-world.firebasestorage.app',
	messagingSenderId: '528791015982',
	appId: '1:528791015982:web:b93486a590e78eaa58c5bf',
} as const;

export function isFirebaseConfigured(): boolean {
	return Object.values(firebaseConfig).every(
		(value) => value.length > 0 && !value.startsWith('YOUR_')
	);
}
