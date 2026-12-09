import { createClient } from "@/lib/supabase/client";
import { toSupabaseApiError } from "@/services/api/supabaseError";
import type { SignInCredentials, SignUpCredentials, SignUpOutcome } from "@/types";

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

  async signOut(): Promise<void> {
    const supabase = createClient();
    const { error } = await supabase.auth.signOut();
    if (error) {
      throw toSupabaseApiError(error, "No se pudo cerrar sesión.");
    }
  },
};
