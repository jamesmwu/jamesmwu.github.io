import { BookOpen, Dumbbell, Flag, LogOut, ArrowUpLeft } from 'lucide-react';
import { useAuth } from '@/auth/useAuth';
import Recipes from '@/personal/Recipes';
import Workouts from '@/personal/Workouts';
import Goals from '@/personal/Goals';
import '@fontsource-variable/newsreader';
import './personal.css';

const tabs = {
	recipes: { icon: BookOpen, title: 'Recipes', View: Recipes },
	workouts: { icon: Dumbbell, title: 'Workouts', View: Workouts },
	goals: { icon: Flag, title: 'Goals', View: Goals },
};
export default function Personal({
	uid,
	page,
}: {
	uid: string;
	page: keyof typeof tabs;
}) {
	const { signOutOwner } = useAuth();
	const { View, title } = tabs[page];
	return (
		<div className={'personal ' + page}>
			<title>{title} · James Wu</title>
			<header className="desk-head">
				<a href="#home" className="wordmark" aria-label="James Wu home">
					<ArrowUpLeft />
					James Wu
				</a>
				<nav aria-label="Personal">
					{Object.entries(tabs).map(([key, { icon: Icon, title }]) => (
						<a
							key={key}
							href={'#' + key}
							aria-current={key === page ? 'page' : undefined}
						>
							<Icon />
							{title}
						</a>
					))}
				</nav>
				<button
					type="button"
					className="logout"
					onClick={() => void signOutOwner()}
				>
					<LogOut />
					Sign out
				</button>
			</header>
			<main>
				<View uid={uid} />
			</main>
		</div>
	);
}
