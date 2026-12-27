export type BiomeId = 'studio' | 'garden' | 'peak' | 'harbor' | (string & {});

export type LandmarkType =
	| 'tower'
	| 'workshop'
	| 'rocket'
	| 'lantern'
	| 'cottage'
	| 'tree'
	| 'park'
	| 'track'
	| 'mountain'
	| 'pavilion'
	| 'lighthouse'
	| 'house'
	| 'observatory'
	| 'crystal'
	| 'flag'
	| (string & {});

export interface Vec3 {
	x: number;
	y: number;
	z: number;
}

export interface IslandOffset {
	x: number;
	z: number;
}

export interface PriorityItem {
	id: string;
	text: string;
	pinned: boolean;
	completed: boolean;
}

export type ProgressKind = 'bar' | 'target' | 'countdown';

export interface NodeProgress {
	kind: ProgressKind;
	label?: string;
	current?: number;
	target?: number;
	unit?: string;
	date?: string;
}

export interface WorldIsland {
	id: string;
	title: string;
	biome: BiomeId;
	color: string;
	accent?: string;
	position?: Vec3;
	order: number;
}

export interface WorldNode {
	id: string;
	islandId: string;
	title: string;
	landmarkType: LandmarkType;
	color?: string;
	notes?: string;
	priorities: PriorityItem[];
	progress?: NodeProgress | null;
	offset?: IslandOffset;
}

export interface WorldConnection {
	id: string;
	fromIslandId: string;
	toIslandId: string;
	fromNodeId?: string;
	toNodeId?: string;
	label: string;
	color?: string;
}

export interface WorldUpdate {
	id: string;
	islandId: string;
	nodeId?: string;
	title: string;
	body: string;
	source: string;
	createdAt: string;
	dismissed: boolean;
}

export interface WorldConfig {
	title?: string;
	webhookUrl?: string;
}

export interface WorldData {
	config: WorldConfig;
	islands: WorldIsland[];
	nodes: WorldNode[];
	connections: WorldConnection[];
	updates: WorldUpdate[];
}

export interface WorldSeed {
	config?: WorldConfig;
	islands: WorldIsland[];
	nodes: WorldNode[];
	connections: WorldConnection[];
	updates?: WorldUpdate[];
}

export interface WorldApi {
	data: WorldData;
	loading: boolean;
	empty: boolean;
	error: string | null;
	save: (changes: Partial<WorldData>) => Promise<void>;
	remove: (target: WorldTarget) => Promise<void>;
}

export type WorldTarget =
	| { kind: 'island'; id: string }
	| { kind: 'node'; id: string }
	| { kind: 'connection'; id: string };
