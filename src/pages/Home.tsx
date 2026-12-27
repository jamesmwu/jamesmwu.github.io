import { useState, useCallback, useEffect } from 'react';

import { useAuth } from '@/auth/useAuth';
import IntroAnimation from '@/components/IntroAnimation';
import { SiteChrome } from '@/components/public/SiteChrome';
import { Container } from '@/components/layout/Container';
import Footer from '@/components/layout/Footer';
import Hero from '@/components/sections/Hero';
import Experience from '@/components/sections/Experience';
import Projects from '@/components/sections/Projects';
import About from '@/components/sections/About';
import Directory from '@/components/sections/Directory';

export default function Home({
	skipIntro = false,
	showWorldButton = false,
	onOpenWorld,
}: {
	skipIntro?: boolean;
	showWorldButton?: boolean;
	onOpenWorld?: () => void;
}) {
	const { message, clearMessage } = useAuth();
	const [showIntro, setShowIntro] = useState(!skipIntro);
	const [contentVisible, setContentVisible] = useState(skipIntro);

	const handleIntroComplete = useCallback(() => {
		setShowIntro(false);
		setContentVisible(true);
	}, []);

	useEffect(() => {
		if (!message) return;
		const timer = window.setTimeout(() => clearMessage(), 4000);
		return () => window.clearTimeout(timer);
	}, [message, clearMessage]);

	return (
		<>
			{showIntro && <IntroAnimation onComplete={handleIntroComplete} />}
			<div
				className={`min-h-screen transition-opacity duration-500 ${
					contentVisible ? 'opacity-100' : 'opacity-0'
				}`}
			>
				<Container>
					<main>
						<Hero
							actions={
								contentVisible ? (
									<div className="site-chrome-wrap">
										<SiteChrome
											showWorldButton={showWorldButton}
											onOpenWorld={onOpenWorld ?? (() => undefined)}
										/>
										{message && (
											<button
												type="button"
												className="site-toast"
												onClick={clearMessage}
											>
												{message}
											</button>
										)}
									</div>
								) : null
							}
						/>
						<Experience />
						<Projects />
						<About />
						<Directory />
					</main>
					<Footer />
				</Container>
			</div>
		</>
	);
}
