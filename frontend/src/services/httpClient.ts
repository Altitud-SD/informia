import { createClient } from "@/lib/supabase/client";

export async function getBearerToken(): Promise<string> {
  const supabase = createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.access_token) {
    throw new Error("Tu sesión expiró. Volvé a iniciar sesión.");
  }
  return session.access_token;
}

export async function apiRequestJson<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = await getBearerToken();
  const res = await fetch(path, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  if (!res.ok) {
    let detail = `Error ${res.status}`;
    try {
      const body = await res.json();
      detail = body.detail || detail;
    } catch {
      // ignore non-JSON error
    }
    throw new Error(detail);
  }
  return res.json() as Promise<T>;
}

export async function apiRequestBlob(path: string): Promise<Blob> {
  const token = await getBearerToken();
  const res = await fetch(path, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    let detail = `Error ${res.status} al descargar el archivo`;
    try {
      const body = await res.json();
      detail = body.detail || detail;
    } catch {
      // ignore non-JSON error
    }
    throw new Error(detail);
  }
  return res.blob();
}
