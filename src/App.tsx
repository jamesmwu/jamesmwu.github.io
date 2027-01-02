import { lazy, Suspense, useEffect, useState } from 'react';
import { AuthProvider } from '@/auth/AuthProvider';
import { useAuth } from '@/auth/useAuth';
import Home from '@/pages/Home';

const Personal = lazy(() => import('./pages/Personal'));

function Site() {
	const { user, isOwner, ready } = useAuth();
	const [page, setPage] = useState(location.hash.slice(1));
	useEffect(() => {
		const change = () => {
			setPage(location.hash.slice(1));
			window.scrollTo(0, 0);
		};
		window.addEventListener('hashchange', change);
		return () => window.removeEventListener('hashchange', change);
	}, []);
	if (page === 'recipes' || page === 'workouts' || page === 'goals') {
		if (!ready) return null;
		if (user && isOwner)
			return (
				<Suspense fallback={null}>
					<Personal key={user.uid + page} uid={user.uid} page={page} />
				</Suspense>
			);
	}
	return <Home skipIntro={!!page || isOwner} />;
}

export default function App() {
	return (
		<AuthProvider>
			<Site />
		</AuthProvider>
	);
}
