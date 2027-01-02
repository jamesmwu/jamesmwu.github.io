import { ArrowUpRight, ArrowRight, Play, Plus } from 'lucide-react';
import book from './art/book.svg';
import weights from './art/weights.svg';
import hills from './art/hills.svg';
import Goals from './Goals';
import type { Active } from './useActive';
import { completedSets } from './training';
import './dashboard.css';

export default function Dashboard({
	uid,
	active,
}: {
	uid: string;
	active: Active;
}) {
	const date = new Date();
	const time = date.getHours();
	const greeting = time < 12 ? 'morning' : time < 18 ? 'afternoon' : 'evening';
	const { draft, start } = active;
	const logged = draft ? completedSets(draft).length : 0;
	return (
		<>
			<div className="horizon">
				<img src={hills} alt="" />
				<div>
					<p>
						{date.toLocaleDateString('en-US', {
							weekday: 'long',
							month: 'long',
							day: 'numeric',
						})}
					</p>
					<h1>Good {greeting}, James.</h1>
				</div>
			</div>
			<div className="destinations">
				<section className="training-door">
					<img src={weights} alt="" />
					<h2>
						<a href="#fitness">
							Fitness <ArrowUpRight />
						</a>
					</h2>
					{draft && (
						<p>
							<i />
							{logged} {logged === 1 ? 'set' : 'sets'} logged
						</p>
					)}
					<button className="quick" onClick={() => start()}>
						{draft ? <ArrowRight /> : <Play />}
						{draft ? 'Resume workout' : 'Start workout'}
					</button>
				</section>
				<section className="book-door">
					<img src={book} alt="" />
					<h2>
						<a href="#recipes">
							Recipe book <ArrowUpRight />
						</a>
					</h2>
					<a className="quick" href="#recipes/new">
						<Plus />
						Add recipe
					</a>
				</section>
			</div>
			<Goals uid={uid} />
		</>
	);
}
