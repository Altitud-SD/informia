export interface AuthSessionUser {
  id: string;
  email: string;
}

export interface SignInCredentials {
  email: string;
  password: string;
}

export interface SignUpCredentials extends SignInCredentials {
  fullName: string;
  redirectTo: string;
}

export interface SignUpOutcome {
  hasActiveSession: boolean;
}
