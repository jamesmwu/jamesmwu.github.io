export type Item = { id: string; title: string; created: number };
export type Recipe = Item & {
	ingredients?: string;
	steps?: string;
	servings?: number;
	minutes?: number;
	favorite?: boolean;
	photo?: string;
};
export type Goal = Item & {
	done?: boolean;
	finished?: string;
	due?: string;
	target?: number;
	progress?: number;
	unit?: string;
};
export type Lift = { name: string; weight: string; reps: string; sets: string };
export type Session = Item & {
	date: string;
	run: boolean;
	distance?: string;
	time?: string;
	unit: string;
	lifts?: Lift[];
	link?: string;
};

export function localDay(d = new Date()) {
	return [
		d.getFullYear(),
		String(d.getMonth() + 1).padStart(2, '0'),
		String(d.getDate()).padStart(2, '0'),
	].join('-');
}

export function dateLabel(
	day: string,
	options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' },
) {
	return new Date(day + 'T12:00').toLocaleDateString('en-US', options);
}

export function lines(text = '') {
	return text
		.split(/\r?\n/)
		.map((line) => line.trim().replace(/^[-•]\s+/, ''))
		.filter(Boolean);
}

const fractions: Record<string, number> = {
	'¼': 1 / 4,
	'½': 1 / 2,
	'¾': 3 / 4,
	'⅓': 1 / 3,
	'⅔': 2 / 3,
	'⅛': 1 / 8,
	'⅜': 3 / 8,
	'⅝': 5 / 8,
	'⅞': 7 / 8,
};

function quantity(value: number) {
	const whole = Math.floor(value);
	const part = Object.entries(fractions).find(
		([, n]) => Math.abs(value - whole - n) < 0.0001,
	);
	if (part) return (whole || '') + part[0];
	return String(Number(value.toFixed(3)) || value);
}

// Only scale a recognizable leading amount. Leave ranges and prose intact.
export function scale(line: string, factor: number) {
	if (factor === 1) return line;
	const match = line.match(
		/^(?:(?:(\d+)\s+)?(\d+)\/(\d+)|(?:(\d+)\s*)?([¼½¾⅓⅔⅛⅜⅝⅞])|(\d*\.?\d+))(.*)$/u,
	);
	if (!match) return line;
	const [, whole, num, den, integer, part, decimal, tail] = match;
	if (/^\s*(?:[-–—/,×.]|to\s+\d|\d|x\s*\d)/i.test(tail)) return line;
	const amount = part
		? Number(integer || 0) + fractions[part]
		: num
			? Number(whole || 0) + Number(num) / Number(den)
			: Number(decimal);
	return Number.isFinite(amount) ? quantity(amount * factor) + tail : line;
}

export function pace(time = '', distance = '') {
	const seconds = time.split(':').reduce((sum, n) => sum * 60 + Number(n), 0);
	const perUnit = Math.round(seconds / Number(distance));
	if (!Number.isFinite(perUnit) || perUnit <= 0) return '—';
	return Math.floor(perUnit / 60) + ':' + String(perUnit % 60).padStart(2, '0');
}

export function exerciseKey(name: string) {
	return name.trim().toLowerCase();
}

// Earlier logs stored several identical sets in a single row.
export function exercises(lifts: Lift[] = []) {
	const result: { name: string; sets: Lift[] }[] = [];
	for (const lift of lifts) {
		let group = result.at(-1);
		if (!group || exerciseKey(group.name) !== exerciseKey(lift.name)) {
			group = { name: lift.name, sets: [] };
			result.push(group);
		}
		const last = group.sets.at(-1);
		if (last && last.weight === lift.weight && last.reps === lift.reps) {
			last.sets = String(Number(last.sets) + Number(lift.sets));
		} else group.sets.push({ ...lift });
	}
	return result;
}
export function setCount(lifts: Lift[] = []) {
	return lifts.reduce((n, l) => n + Number(l.sets), 0);
}
export function volume(lifts: Lift[] = []) {
	return lifts.reduce(
		(n, l) => n + Number(l.sets) * Number(l.weight) * Number(l.reps),
		0,
	);
}

export function progressOf(goal: Goal, progress: number) {
	const done = progress >= (goal.target || 1);
	return {
		...goal,
		progress,
		done,
		finished: done ? goal.finished || localDay() : '',
	};
}
