export function isDemoMode(): boolean {
	return import.meta.env.DEV && window.location.search.includes('demo=1');
}

export function wantsPublicSite(): boolean {
	return new URLSearchParams(window.location.search).get('site') === 'public';
}

export function setPublicSiteQuery(enabled: boolean) {
	const url = new URL(window.location.href);
	if (enabled) url.searchParams.set('site', 'public');
	else url.searchParams.delete('site');
	window.history.replaceState({}, '', url);
}
