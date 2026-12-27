import { useAuth } from '@/auth/useAuth';

function GoogleMark() {
	return (
		<svg viewBox="0 0 24 24" aria-hidden="true" className="google-mark">
			<path
				fill="#4285F4"
				d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5c-.3 1.5-1.2 2.8-2.5 3.6v3h4c2.4-2.2 3.5-5.4 3.5-8.7z"
			/>
			<path
				fill="#34A853"
				d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-4-3c-1.1.7-2.5 1.2-3.9 1.2-3 0-5.6-2-6.5-4.8H1.4v3.1C3.4 21.3 7.4 24 12 24z"
			/>
			<path
				fill="#FBBC05"
				d="M5.5 14.5c-.2-.7-.4-1.4-.4-2.5s.1-1.8.4-2.5V6.4H1.4C.5 8.2 0 10 0 12s.5 3.8 1.4 5.6l4.1-3.1z"
			/>
			<path
				fill="#EA4335"
				d="M12 4.8c1.7 0 3.3.6 4.5 1.7l3.4-3.4C17.9 1.2 15.2 0 12 0 7.4 0 3.4 2.7 1.4 6.4l4.1 3.1C6.4 6.8 9 4.8 12 4.8z"
			/>
		</svg>
	);
}

export function SiteChrome({
	showWorldButton,
	onOpenWorld,
}: {
	showWorldButton: boolean;
	onOpenWorld: () => void;
}) {
	const { isOwner, signIn, signOutOwner } = useAuth();

	return (
		<div className="site-chrome">
			{showWorldButton && (
				<button type="button" className="site-chrome-btn" onClick={onOpenWorld}>
					World
				</button>
			)}
			{isOwner ? (
				<button type="button" className="site-chrome-btn muted" onClick={() => void signOutOwner()}>
					Sign out
				</button>
			) : (
				<button type="button" className="site-chrome-btn" onClick={() => void signIn()}>
					<GoogleMark />
					Sign in
				</button>
			)}
		</div>
	);
}
