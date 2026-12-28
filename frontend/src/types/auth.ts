export type LoginMode = "signin" | "signup" | "forgot";

export interface AuthFeedback {
  variant: "error" | "success" | "info";
  text: string;
}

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

export interface ResetPasswordRequest {
  email: string;
  redirectTo: string;
}
