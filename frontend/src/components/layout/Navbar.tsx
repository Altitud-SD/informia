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
    <header className="no-print sticky top-0 z-30 border-b border-line-subtle bg-surface/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:flex-nowrap sm:py-3">
        <div className="flex items-center gap-3 sm:gap-6">
          <Link href="/dashboard" aria-label="Ir al panel de Informia">
            <BrandMark size="sm" />
          </Link>

          <nav aria-label="Navegación principal">
            <ul className="flex items-center gap-1 text-xs sm:text-sm">
              <li>
                <Link
                  href="/dashboard"
                  aria-current={isReportsActive ? "page" : undefined}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 font-medium transition sm:px-3 ${
                    isReportsActive
                      ? "bg-brand-soft-bg text-brand-soft-ink"
                      : "text-ink-secondary hover:bg-surface-subtle hover:text-ink"
                  }`}
                >
                  <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Informes</span>
                </Link>
              </li>
              <li>
                <Link
                  href="/settings"
                  aria-current={isSettingsActive ? "page" : undefined}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 font-medium transition sm:px-3 ${
                    isSettingsActive
                      ? "bg-brand-soft-bg text-brand-soft-ink"
                      : "text-ink-secondary hover:bg-surface-subtle hover:text-ink"
                  }`}
                >
                  <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="hidden xs:inline sm:inline">Mi Perfil y Estilo</span>
                  <span className="xs:hidden sm:hidden">Perfil</span>
                </Link>
              </li>
            </ul>
          </nav>
        </div>

        <aside className="flex items-center gap-3">
          {displayEmail && (
            <span className="hidden text-xs text-ink-muted md:inline">{displayEmail}</span>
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
