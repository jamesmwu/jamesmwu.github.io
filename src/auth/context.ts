import { createContext } from 'react';
import type { User } from 'firebase/auth';

export interface AuthContextValue {
	ready: boolean;
	user: User | null;
	isOwner: boolean;
	configured: boolean;
	message: string | null;
	clearMessage: () => void;
	signIn: () => Promise<void>;
	signOutOwner: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
