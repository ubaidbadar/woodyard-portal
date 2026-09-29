export interface BrandColor {
  hex:  string;
  name: string;
}

export interface SocialAccount {
  id:             string;
  userId:         string;
  platform:       string;
  platformUserId: string;
  username:       string;
  displayName:    string;
  avatar:         string | null;
  tokenExpiry:    string | null;
  scopes:         string[];
  isActive:       boolean;
  createdAt:      string;
  updatedAt:      string;
  canPost:        boolean;
  pageId:         string | null;
  pageName:       string | null;
  pageAvatar:     string | null;
}

export interface User {
  id:                 string;
  name:               string;
  email:              string;
  avatar:             string | null;
  onboardingComplete: boolean;
  website:            string | null;
  providers:          SocialAccount[];
  brandTones:         string[];
  contentPillars:     string[];
  brandColors:        BrandColor[];
}

export interface AuthState {
  user:            User;
  token:           string | null;
  isAuthenticated: boolean;
}

export interface AuthContextType extends AuthState {
  setAuth: (user: Partial<User>, token?: string) => void;
  logout:  () => void;
}

export const AUTH_STATE: AuthState = {
  user: {
    id:                 '',
    name:               '',
    email:              '',
    avatar:             null,
    onboardingComplete: false,
    website:            null,
    providers:          [],
    brandTones:         [],
    contentPillars:     [],
    brandColors:        [],
  },
  token:           null,
  isAuthenticated: false,
};