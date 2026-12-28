import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createServerSupabase } from "@/lib/supabase/server";

const EMAIL_OTP_TYPES = new Set<EmailOtpType>([
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
]);

function resolveSafeNextPath(nextParam: string | null): string | null {
  if (!nextParam) return null;
  if (!nextParam.startsWith("/") || nextParam.startsWith("//") || nextParam.includes("\\")) {
    return null;
  }
  return nextParam;
}

function isRecoverySessionJwt(accessToken: string | undefined): boolean {
  if (!accessToken) return false;
  const parts = accessToken.split(".");
  if (parts.length !== 3) return false;

  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(Buffer.from(base64, "base64").toString("utf8")) as {
      amr?: Array<string | { method?: string }>;
    };
    if (!Array.isArray(payload.amr)) return false;
    return payload.amr.some((entry) =>
      typeof entry === "string" ? entry === "recovery" : entry?.method === "recovery"
    );
  } catch {
    return false;
  }
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const typeParam = searchParams.get("type");
  const safeNext = resolveSafeNextPath(searchParams.get("next"));
  const isExplicitRecovery = typeParam === "recovery" || safeNext === "/reset-password";

  const supabase = await createServerSupabase();

  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const target =
        safeNext ??
        (isExplicitRecovery || isRecoverySessionJwt(data.session?.access_token)
          ? "/reset-password"
          : "/dashboard");
      return NextResponse.redirect(`${origin}${target}`);
    }
  } else if (tokenHash && typeParam && EMAIL_OTP_TYPES.has(typeParam as EmailOtpType)) {
    const { data, error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: typeParam as EmailOtpType,
    });
    if (!error) {
      const target =
        safeNext ??
        (isExplicitRecovery || isRecoverySessionJwt(data.session?.access_token)
          ? "/reset-password"
          : "/dashboard");
      return NextResponse.redirect(`${origin}${target}`);
    }
  }

  if (isExplicitRecovery) {
    return NextResponse.redirect(`${origin}/reset-password?error=invalid_link`);
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback`);
}
