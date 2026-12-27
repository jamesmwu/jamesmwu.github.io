import { lazy, Suspense, useCallback, useState } from 'react';

import { AuthProvider } from '@/auth/AuthProvider';
import { useAuth } from '@/auth/useAuth';
import { isDemoMode, setPublicSiteQuery, wantsPublicSite } from '@/lib/demoMode';
import Home from '@/pages/Home';

const WorldGate = lazy(() => import('@/world/WorldGate'));

function AppShell() {
	const { ready, isOwner } = useAuth();
	const demo = isDemoMode();
	const [publicSite, setPublicSite] = useState(() => wantsPublicSite());

	const canEnterWorld = demo || isOwner;
	const showWorld = canEnterWorld && !publicSite;

	const openPublicSite = useCallback(() => {
		setPublicSite(true);
		setPublicSiteQuery(true);
	}, []);

	const openWorld = useCallback(() => {
		setPublicSite(false);
		setPublicSiteQuery(false);
	}, []);

	if (!ready && !demo) {
		return <div className="boot-screen" />;
	}

	if (showWorld) {
		return (
			<Suspense fallback={<div className="world-shell world-loading">Loading world…</div>}>
				<WorldGate demo={demo} isOwner={isOwner} onOpenPublicSite={openPublicSite} />
			</Suspense>
		);
	}

	return (
		<Home
			skipIntro={canEnterWorld}
			showWorldButton={canEnterWorld}
			onOpenWorld={openWorld}
		/>
	);
}

export default function App() {
	return (
		<AuthProvider>
			<AppShell />
		</AuthProvider>
	);
}
