import type { BiomeId } from '@/types/world';

export interface BiomePalette {
	top: string;
	soil: string;
	rock: string;
	accent: string;
	prop: string;
}

const PALETTES: Record<string, BiomePalette> = {
	studio: {
		top: '#e2a15c',
		soil: '#8a5a32',
		rock: '#5c4030',
		accent: '#ffd7a1',
		prop: '#c9844a',
	},
	garden: {
		top: '#7dbe74',
		soil: '#6b4a32',
		rock: '#4d3a2c',
		accent: '#f2c14e',
		prop: '#d9845b',
	},
	peak: {
		top: '#8fbf9a',
		soil: '#6d7b86',
		rock: '#4d5c68',
		accent: '#d7eef8',
		prop: '#d96b5c',
	},
	harbor: {
		top: '#d8c39a',
		soil: '#8a7050',
		rock: '#4e5d6b',
		accent: '#9fd0ff',
		prop: '#5b8def',
	},
};

export function biomePalette(biome: BiomeId, color?: string, accent?: string): BiomePalette {
	const base = PALETTES[biome] ?? PALETTES.garden;
	return {
		...base,
		top: color || base.top,
		accent: accent || base.accent,
	};
}
