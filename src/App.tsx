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
			window.scrollTo({ top: 0, behavior: 'instant' });
		};
		window.addEventListener('hashchange', change);
		return () => window.removeEventListener('hashchange', change);
	}, []);
	const [name, ...path] = page.split('/');
	const section = name === 'workouts' ? 'fitness' : name;
	if (
		section === 'personal' ||
		section === 'recipes' ||
		section === 'fitness' ||
		section === 'goals'
	) {
		if (!ready) return null;
		if (user && isOwner)
			return (
				<Suspense fallback={null}>
					<Personal
						key={user.uid}
						uid={user.uid}
						section={section}
						path={path}
					/>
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
