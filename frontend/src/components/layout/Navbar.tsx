"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FileText, LogOut, Settings } from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";
import { Button } from "@/components/ui/Button";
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

  const isReportsActive = pathname.startsWith("/dashboard") || pathname.startsWith("/reports");
  const isSettingsActive = pathname.startsWith("/settings");

  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-6">
          <Link href="/dashboard" aria-label="Ir al panel de Informia">
            <BrandMark size="sm" />
          </Link>

          <nav aria-label="Navegación principal">
            <ul className="flex items-center gap-1 text-sm">
              <li>
                <Link
                  href="/dashboard"
                  aria-current={isReportsActive ? "page" : undefined}
                  className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition ${
                    isReportsActive
                      ? "bg-brand-50 text-brand-700"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <FileText className="h-4 w-4" aria-hidden="true" />
                  Informes
                </Link>
              </li>
              <li>
                <Link
                  href="/settings"
                  aria-current={isSettingsActive ? "page" : undefined}
                  className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition ${
                    isSettingsActive
                      ? "bg-brand-50 text-brand-700"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <Settings className="h-4 w-4" aria-hidden="true" />
                  Mi Perfil y Estilo
                </Link>
              </li>
            </ul>
          </nav>
        </div>

        <aside className="flex items-center gap-3">
          {displayEmail && (
            <span className="hidden text-xs text-slate-500 sm:inline">{displayEmail}</span>
          )}
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void handleLogout()}
            icon={<LogOut className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            Salir
          </Button>
        </aside>
      </div>
    </header>
  );
}
