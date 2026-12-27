import { useMemo } from 'react';

import { WorldApp } from '@/components/world/WorldApp';
import { useDemoWorld } from '@/world/useDemoWorld';
import { useFirestoreWorld } from '@/world/useFirestoreWorld';

export default function WorldGate({
	demo,
	isOwner,
	onOpenPublicSite,
}: {
	demo: boolean;
	isOwner: boolean;
	onOpenPublicSite: () => void;
}) {
	const demoApi = useDemoWorld();
	const firestoreApi = useFirestoreWorld(isOwner && !demo);
	const api = useMemo(() => (demo ? demoApi : firestoreApi), [demo, demoApi, firestoreApi]);

	return <WorldApp api={api} demo={demo} onOpenPublicSite={onOpenPublicSite} />;
}
