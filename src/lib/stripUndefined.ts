export function stripUndefined<T>(value: T): T {
	if (Array.isArray(value)) {
		return value.map((item) => stripUndefined(item)) as T;
	}

	if (value && typeof value === 'object' && !(value instanceof Date)) {
		const cleaned: Record<string, unknown> = {};
		for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
			if (nested === undefined) continue;
			cleaned[key] = stripUndefined(nested);
		}
		return cleaned as T;
	}

	return value;
}
