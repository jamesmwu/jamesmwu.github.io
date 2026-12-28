import { useState } from 'react';

import type { WorldApi } from '@/types/world';
import { applyChanges, emptyWorld } from './worldModel';

export function useDemoWorld(): WorldApi {
	const [data, setData] = useState(emptyWorld);
	return {
		data,
		loading: false,
		error: null,
		async save(changes) {
			setData((prev) => applyChanges(prev, changes));
		},
	};
}
