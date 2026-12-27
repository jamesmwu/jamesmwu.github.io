export const ALLOWED_EMAILS = [
	'patatojames@gmail.com',
	'jamesw0462@gmail.com',
] as const;

export function isAllowedEmail(email: string | null | undefined): boolean {
	if (!email) return false;
	const normalized = email.toLowerCase();
	return (ALLOWED_EMAILS as readonly string[]).includes(normalized);
}
