import type { Island } from '../types/world.ts';

// Match locally. The island's name and optional description never leave the app
// for generation. The description takes precedence over the name.
export const landscapes = [
	{ id: 'space', name: 'Launch site', words: /rocket|aerospace|launch|spacex|astronaut|mars|moon/ },
	{
		id: 'grove',
		name: 'Blossom shrine',
		words:
			/japan|tokyo|kyoto|asia|shrine|zen|meditat|yoga|peace|self care|mind|spirit|journal|reflect|blossom|cherry|sakura|bamboo|temple/,
	},
	{
		id: 'music',
		name: 'Piano garden',
		words:
			/music|singing|song|band\b|guitar|piano|sound|audio|concert|podcast|violin|instrument|jazz|drum/,
	},
	{
		id: 'books',
		name: 'Reading nook',
		words: /book|read|writ|study|stories|story|library|literature|novel/,
	},
	{
		id: 'coast',
		name: 'Tropical coast',
		words:
			/beach|ocean|sea\b|sail|vacation|holiday|travel|trip|swim|surf|cruise|visit|harbo[u]?r|tropic|hawai|bali|lighthouse|coast|dive|boat/,
	},
	{
		id: 'summit',
		name: 'Alpine trails',
		words:
			/health|fitness|wellness|workout|gym|run|marathon|climb|mountain|hik|alpine|snow|ski\b|winter|sport|train|bike|cycling|exercise|outdoor|adventure|camp|summit|trail/,
	},
	{
		id: 'keep',
		name: 'Castle gardens',
		words:
			/castle|kingdom|dungeon|fantasy|dragon|\brpg|finance|budget|bank|invest|wealth|money|saving|tax|bills|game|gaming|medieval/,
	},
	{
		id: 'studio',
		name: 'Artist’s mill',
		words:
			/paint|\bart\b|creat|design|draw|photo|film|video|studio|craft|hobb|windmill|farm|food|cook|bak|garden|plants?|flower/,
	},
	{
		id: 'dome',
		name: 'Observatory',
		words:
			/stars?\b|space|sky|planet|astronom|observatory|research|universit|school|study|studies|course|class|learn|college|exam|book|read|writ|educat|math|science|library|language|explor/,
	},
	{
		id: 'city',
		name: 'Skyline',
		words:
			/city|tech|engineer|code|coding|work|offic|job|software|startup|career|build|business|project|\bapp|aptets|computer|web|product|market|client|meeting|\bai\b|develop|program|sales|company|admin|hustle/,
	},
	{
		id: 'cottage',
		name: 'Woodland cottage',
		words:
			/home|family|friends|house|cottage|cabin|chore|personal|life|love|wedding|pet|dog|cat|shopping|grocer|errand|clean|forest|wood|cozy|relax/,
	},
] as const;

export type Landscape = (typeof landscapes)[number]['id'];

export function hash(value: string) {
	let n = 2166136261;
	for (const c of value) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
	return n >>> 0;
}

export function randomSource(seed: number) {
	return () => {
		seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
		return seed / 4294967296;
	};
}

export function landscape(island: Island) {
	const match = (text: string) => landscapes.find((style) => style.words.test(text.toLowerCase()));
	return (
		landscapes.find((style) => style.id === island.style) ??
		match(island.inspiration ?? '') ??
		match(island.title) ??
		(!island.title
			? landscapes.find((style) => style.id === 'grove')!
			: landscapes[hash(island.title) % landscapes.length])
	);
}

export function appearance(island: Island) {
	const style = landscape(island).id;
	const text = (island.title + ' ' + (island.inspiration ?? '')).toLowerCase();
	const seed = hash(text + island.id);
	const autumn = /autumn|fall\b|maple|orange/.test(text);
	const blossom = /blossom|pink|spring|sakura|flower|wedding/.test(text) || style === 'grove';
	const snow = /snow|winter|\bice\b|ski\b/.test(text);
	const desert = /desert|sand|dune|egypt|beach/.test(text) || style === 'coast';
	const accent = /purple|lavender|violet/.test(text)
		? 0x9461ce
		: /blue|ocean/.test(text)
			? 0x337fca
			: /red|fire/.test(text)
				? 0xe14735
				: /pink/.test(text)
					? 0xe4639b
					: /green/.test(text)
						? 0x278f76
						: [0xf15e37, 0xf5a638, 0x339c8f, 0xcd4953, 0x4468bf][seed % 5];
	return { style, seed, autumn, blossom, snow, desert, accent };
}
