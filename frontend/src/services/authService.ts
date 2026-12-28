import { createClient } from "@/lib/supabase/client";
import { toSupabaseApiError } from "@/services/api/supabaseError";
import type {
  ResetPasswordRequest,
  SignInCredentials,
  SignUpCredentials,
  SignUpOutcome,
} from "@/types";

export const authService = {
  async signInWithEmail({ email, password }: SignInCredentials): Promise<void> {
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      throw toSupabaseApiError(error, "No se pudo iniciar sesión.");
    }
  },

  async signUpWithEmail({
    email,
    password,
    fullName,
    redirectTo,
  }: SignUpCredentials): Promise<SignUpOutcome> {
    const supabase = createClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
        emailRedirectTo: redirectTo,
      },
    });
    if (error) {
      throw toSupabaseApiError(error, "No se pudo crear la cuenta.");
    }
    return { hasActiveSession: Boolean(data.session) };
  },

  async requestPasswordReset({ email, redirectTo }: ResetPasswordRequest): Promise<void> {
    const supabase = createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo,
    });
    if (error) {
      throw toSupabaseApiError(error, "No se pudo enviar el correo de recuperación.");
    }
  },

  async updatePassword(password: string): Promise<void> {
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      throw toSupabaseApiError(error, "No se pudo actualizar la contraseña.");
    }
  },

  async signOut(): Promise<void> {
    const supabase = createClient();
    const { error } = await supabase.auth.signOut();
    if (error) {
      throw toSupabaseApiError(error, "No se pudo cerrar sesión.");
    }
  },
};
