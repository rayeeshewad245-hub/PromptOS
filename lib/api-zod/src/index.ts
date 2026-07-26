export * from './generated/api';

// Auth user shape returned from Replit OIDC and stored in sessions
export interface AuthUser {
  id: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  profileImageUrl: string | null;
}

