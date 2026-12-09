import { createBrowserClient } from "@supabase/ssr";

function normalizeSupabaseUrl(rawUrl: string | undefined): string {
  const url = (rawUrl ?? "").trim().replace(/\/+$/, "");
  if (!url) {
    throw new Error("Falta la variable NEXT_PUBLIC_SUPABASE_URL en frontend/.env.local.");
  }
  if (url.includes("supabase.com/dashboard")) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL tiene la URL del panel de Supabase. Usá la Project URL (https://<tu-proyecto>.supabase.co)."
    );
  }
  return url.replace(/\/rest\/v1$/i, "");
}

export function createClient() {
  const url = normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "").trim();
  if (!anonKey) {
    throw new Error("Falta la variable NEXT_PUBLIC_SUPABASE_ANON_KEY en frontend/.env.local.");
  }
  return createBrowserClient(url, anonKey);
}
