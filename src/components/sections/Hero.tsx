import type { ReactNode } from 'react';

export default function Hero({ actions }: { actions?: ReactNode }) {
	return (
		<section className='py-12'>
			<div className='flex items-start justify-between gap-4'>
				<h2 className='font-mono text-3xl font-semibold tracking-tight text-accent'>
					JAMES WU
				</h2>
				{actions}
			</div>
			<div className='mt-2 space-y-2 text-sm leading-relaxed text-muted'>
				<p>software engineer, pickleball enthusiast</p>
			</div>
		</section>
	);
}
