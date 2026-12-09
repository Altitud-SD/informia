"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authService } from "@/services/authService";

export function LoginForm() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "error" | "ok"; text: string } | null>(null);

  async function handleEmailAuth(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      if (mode === "signin") {
        await authService.signInWithEmail(email, password);
        router.push("/dashboard");
        router.refresh();
      } else {
        const data = await authService.signUpWithEmail(
          email,
          password,
          fullName,
          `${window.location.origin}/auth/callback`
        );
        if (data.session) {
          router.push("/dashboard");
          router.refresh();
          return;
        }
        setMessage({
          type: "ok",
          text: "Cuenta creada. Si Supabase pide confirmación, revisá tu correo o iniciá sesión.",
        });
      }
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "No se pudo iniciar sesión.",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
      <div className="flex items-center gap-2.5">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-700 font-bold text-white">
          In
        </span>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Informia</h1>
          <p className="text-xs text-slate-500">Acceso privado para profesionales</p>
        </div>
      </div>

      <form onSubmit={handleEmailAuth} className="mt-6 space-y-4">
        {mode === "signup" && (
          <div>
            <label className="block text-xs font-medium text-slate-700">Nombre profesional</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Lic. Claudia Fontana"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-slate-700">Correo electrónico</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nombre@consultorio.com"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">Contraseña</label>
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Mínimo 6 caracteres"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
          />
        </div>

        {message && (
          <p
            className={`rounded-lg px-3 py-2 text-xs ${
              message.type === "error"
                ? "bg-red-50 text-red-700"
                : "bg-emerald-50 text-emerald-700"
            }`}
          >
            {message.text}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-800 disabled:opacity-50"
        >
          {loading ? "Ingresando..." : mode === "signin" ? "Iniciar sesión" : "Crear cuenta"}
        </button>
      </form>

      <p className="mt-5 text-center text-xs text-slate-500">
        {mode === "signin" ? "¿Primera vez?" : "¿Ya tenés cuenta?"}{" "}
        <button
          type="button"
          onClick={() => {
            setMode(mode === "signin" ? "signup" : "signin");
            setMessage(null);
          }}
          className="font-semibold text-brand-700 hover:underline"
        >
          {mode === "signin" ? "Registrate acá" : "Iniciá sesión"}
        </button>
      </p>
    </div>
  );
}
