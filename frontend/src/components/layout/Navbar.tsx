"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FileText, LogOut, Settings } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

export function Navbar({ userEmail }: { userEmail?: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, signOut } = useAuth();
  const displayEmail = userEmail ?? user?.email;

  async function handleLogout() {
    await signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-6">
          <Link href="/dashboard" className="flex items-center gap-2 font-semibold text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-700 text-sm font-bold text-white">
              In
            </span>
            <span className="text-lg tracking-tight">Informia</span>
          </Link>

          <nav className="flex items-center gap-1 text-sm">
            <Link
              href="/dashboard"
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition ${
                pathname.startsWith("/dashboard") || pathname.startsWith("/reports")
                  ? "bg-brand-50 text-brand-700"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <FileText className="h-4 w-4" />
              Informes
            </Link>
            <Link
              href="/settings"
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition ${
                pathname.startsWith("/settings")
                  ? "bg-brand-50 text-brand-700"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Settings className="h-4 w-4" />
              Mi Perfil y Estilo
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {displayEmail && <span className="hidden text-xs text-slate-500 sm:inline">{displayEmail}</span>}
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-1.5 rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
          >
            <LogOut className="h-3.5 w-3.5" />
            Salir
          </button>
        </div>
      </div>
    </header>
  );
}
