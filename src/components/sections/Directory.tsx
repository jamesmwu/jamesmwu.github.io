const LINKS = [
	{ label: 'github', url: 'https://github.com/jamesmwu' },
	{ label: 'linkedin', url: 'https://www.linkedin.com/in/james-wu/' },
	{ label: 'email', url: 'mailto:jamesw0462@gmail.com' },
];

export default function Directory() {
	return (
		<section
			id='contact'
			className='py-8'
		>
			<h4 className='font-mono mb-4 text-sm font-semibold uppercase tracking-widest text-black'>
				Connect
			</h4>
			<ul className='flex flex-wrap gap-x-6 text-sm font-mono sm:block sm:space-y-1'>
				{LINKS.map((link) => (
					<li key={link.label}>
						<a
							className='inline-flex min-h-11 items-center sm:min-h-0'
							href={link.url}
							{...(link.url.startsWith('http') || link.url.startsWith('mailto')
								? { target: '_blank', rel: 'noopener noreferrer' }
								: {})}
						>
							{link.label}
						</a>
					</li>
				))}
			</ul>
		</section>
	);
}
