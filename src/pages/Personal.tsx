import { ArrowLeft, ArrowUpLeft, LogOut } from 'lucide-react';
import { useAuth } from '@/auth/useAuth';
import '@fontsource-variable/newsreader';
import './personal.css';
import Dashboard from '@/personal/Dashboard';
import Recipes from '@/personal/Recipes';
import Workouts from '@/personal/Workouts';
import { useActive } from '@/personal/useActive';

type Section = 'personal' | 'goals' | 'recipes' | 'fitness';
export default function Personal({
	uid,
	section,
	path,
}: {
	uid: string;
	section: Section;
	path: string[];
}) {
	const { signOutOwner } = useAuth();
	const active = useActive(uid);
	const home = section === 'personal' || section === 'goals';
	const nested = !!path[0] && !home && (path[0] !== 'live' || !!active.draft);
	const title =
		section === 'recipes'
			? 'Recipe book'
			: section === 'fitness'
				? 'Fitness'
				: 'Home';
	return (
		<div className={'personal ' + (home ? 'dashboard' : section)}>
			<title>{title} · James Wu</title>
			<header className="desk-head">
				{home ? (
					<a href="#home" className="wordmark" aria-label="James Wu website">
						<ArrowUpLeft />
						James Wu
					</a>
				) : (
					<a className="back" href={nested ? '#' + section : '#personal'}>
						<ArrowLeft />
						{nested ? title : 'Home'}
					</a>
				)}
				{active.draft &&
					!home &&
					(section === 'recipes' || (nested && path[0] !== 'live')) && (
						<a
							className="resume-link"
							href="#fitness/live"
							aria-label="Resume workout"
						>
							<i />
							<span>
								Resume<span> workout</span>
							</span>
						</a>
					)}
				<button
					type="button"
					className="logout"
					aria-label="Sign out"
					onClick={() => void signOutOwner()}
				>
					<LogOut />
					<span>Sign out</span>
				</button>
			</header>
			<main key={section}>
				{home ? (
					<Dashboard uid={uid} active={active} />
				) : section === 'recipes' ? (
					<Recipes uid={uid} path={path} />
				) : (
					<Workouts uid={uid} path={path} active={active} />
				)}
			</main>
		</div>
	);
}
