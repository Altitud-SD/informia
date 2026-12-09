import { createBrowserClient } from "@supabase/ssr";
import { getSupabasePublicConfig } from "./config";

export function createClient() {
  const { url, anonKey } = getSupabasePublicConfig();
  if (!url) {
    throw new Error("Falta la variable NEXT_PUBLIC_SUPABASE_URL en frontend/.env.local.");
  }
  if (url.includes("supabase.com/dashboard")) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL tiene la URL del panel de Supabase. Usá la Project URL (https://<tu-proyecto>.supabase.co)."
    );
  }
  if (!anonKey) {
    throw new Error("Falta la variable NEXT_PUBLIC_SUPABASE_ANON_KEY en frontend/.env.local.");
  }
  return createBrowserClient(url, anonKey);
}
