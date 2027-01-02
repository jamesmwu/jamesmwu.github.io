import type { Item } from './model.ts';
export type DailyEntry = Item & {
	date: string;
	kind: 'meal' | 'weight';
	value: string;
	unit: 'kcal' | 'kg' | 'lb';
};
export function readDate(params: URLSearchParams, day: string) {
	const date = params.get('date') || '';
	return /^\d{4}-\d\d-\d\d$/.test(date) &&
		Number.isFinite(Date.parse(date)) &&
		new Date(date).toISOString().slice(0, 10) === date
		? date
		: day;
}

// Links from another app only prefill an editor. Never write from a URL.
export function readMeal(params: URLSearchParams) {
	const kcal = params.get('kcal') || '';
	const name = params.get('name')?.trim().slice(0, 100) || '';
	if (name && /^\d{1,5}$/.test(kcal)) return { title: name, value: kcal };
}

export function pastedMeal(text: string) {
	const link = text.match(/#fitness\/meal\?([^\s)\]]+)/);
	if (link) {
		const meal = readMeal(new URLSearchParams(link[1]));
		if (meal) return meal;
	}
	const row = text.match(/^(.{1,100}?)\s*\|\s*(\d{1,5})(?:\s*kcal)?\s*$/im);
	if (row) return { title: row[1].trim(), value: row[2] };
}

export function readWeight(params: URLSearchParams) {
	for (const unit of ['lb', 'kg'] as const) {
		const amount = params.get(unit)?.trim().replace(',', '.');
		if (amount && /^\d{1,4}(?:\.\d+)?$/.test(amount) && Number(amount) > 0)
			return { unit, value: String(Number(Number(amount).toFixed(2))) };
	}
}

export function calories(entries: DailyEntry[]) {
	return entries
		.filter((i) => i.kind === 'meal')
		.reduce((sum, i) => sum + Number(i.value), 0);
}

export function weightSeries(entries: DailyEntry[], unit: 'lb' | 'kg') {
	return entries
		.filter((i) => i.kind === 'weight')
		.sort((a, b) => a.date.localeCompare(b.date))
		.map((i) => ({
			date: i.date,
			value:
				Number(i.value) *
				(unit === i.unit ? 1 : unit === 'kg' ? 0.45359237 : 1 / 0.45359237),
		}));
}
