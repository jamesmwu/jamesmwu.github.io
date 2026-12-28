export interface Island {
	id: string;
	title: string;
	order: number;
	inspiration?: string;
	style?: string;
}

export interface Task {
	id: string;
	title: string;
	islandId: string;
	parentId: string | null;
	completed: boolean;
	order: number;
	// Existing projects remain folders, even when empty.
	folder?: boolean;
	notes?: string;
	pinned?: boolean;
}

export interface World {
	islands: Island[];
	tasks: Task[];
}

export interface Changes {
	islands?: Island[];
	tasks?: Task[];
	removeTasks?: string[];
	removeIsland?: string;
}

export interface WorldApi {
	data: World;
	loading: boolean;
	error: string | null;
	save: (changes: Changes) => Promise<void>;
}
