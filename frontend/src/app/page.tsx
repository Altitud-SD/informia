import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ClipboardCheck, FileSpreadsheet, ShieldCheck, Sparkles } from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";
import { CardArticle } from "@/components/ui/Card";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Informia — Asistente Clínico de Informes Psicopedagógicos",
  description:
    "Estructurá baterías de tests (WISC-V, BRIEF-2, ENFEN, PROLEXIA y más), calculá baremos automáticamente y redactá informes en Word con privacidad clínica.",
  alternates: {
    canonical: "/",
  },
};

const HOME_FEATURES = [
  {
    Icon: FileSpreadsheet,
    title: "Baterías precargadas",
    description:
      "WISC-V, WPPSI-IV, WAIS-IV, BRIEF-2, SNAP-IV, DIVA-5, d2, VMI, ENFEN, CUMANIN/ES, PROLEXIA y Vineland.",
  },
  {
    Icon: ClipboardCheck,
    title: "Cálculo exacto",
    description:
      "Calcula edad cronológica, rangos normativos y gráficos de perfil sin errores de copiar y pegar.",
  },
  {
    Icon: ShieldCheck,
    title: "Privacidad clínica",
    description:
      "Anonimización automática de nombres y escuelas antes de consultar la IA, y datos aislados por profesional.",
  },
  {
    Icon: Sparkles,
    title: "Listo en Word (.docx)",
    description:
      "Editá cada sección o regenerala con una indicación puntual, y descargá el documento con tablas y firma.",
  },
] as const;

export default async function HomePage() {
  const { url, anonKey } = getSupabasePublicConfig();
  if (url && anonKey) {
    const cookieStore = await cookies();
    const hasAuthCookie = cookieStore.getAll().some((cookie) => cookie.name.startsWith("sb-"));
    if (hasAuthCookie) {
      let authenticatedUser = null;
      try {
        const supabase = await createServerSupabase();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        authenticatedUser = user;
      } catch {
        authenticatedUser = null;
      }
      if (authenticatedUser) {
        redirect("/dashboard");
      }
    }
  }

  return (
    <div className="min-h-screen bg-hero-gradient">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-lg focus:bg-brand-cta focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-ink-inverse"
      >
        Saltar al contenido principal
      </a>

      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-16">
        <header className="flex items-center justify-between gap-4">
          <BrandMark size="md" />
          <nav aria-label="Acceso a la plataforma">
            <Link
              href="/login"
              className="inline-flex min-h-[40px] items-center rounded-lg bg-brand-cta px-4 py-2 text-sm font-semibold text-ink-inverse shadow-sm transition hover:bg-brand-cta-hover"
            >
              Ingresar a Informia
            </Link>
          </nav>
        </header>

        <main id="main-content" tabIndex={-1}>
          <section aria-labelledby="hero-heading" className="mt-12 max-w-3xl sm:mt-16">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-100 px-3 py-1 text-xs font-semibold text-brand-soft-ink">
              Para profesionales de Psicopedagogía
            </span>
            <h1
              id="hero-heading"
              className="mt-4 text-3xl font-bold tracking-tight text-ink sm:text-5xl"
            >
              Informes psicopedagógicos precisos, con tu criterio clínico y en mucho menos tiempo.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-ink-secondary sm:text-lg">
              Cargá los datos del paciente, los puntajes de tu batería de tests y tu percepción
              clínica. Informia clasifica los baremos, entrecruza las áreas con IA y exporta el
              informe listo en Word.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/login"
                className="bg-brand-gradient-interactive inline-flex min-h-[44px] items-center rounded-lg px-6 py-3 text-sm font-semibold text-ink-inverse shadow-sm"
              >
                Comenzar en Informia ahora
              </Link>
            </div>
          </section>

          <section aria-labelledby="features-heading" className="mt-14 sm:mt-16">
            <h2 id="features-heading" className="sr-only">
              Funcionalidades principales
            </h2>
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {HOME_FEATURES.map(({ Icon, title, description }) => (
                <li key={title}>
                  <CardArticle className="h-full p-5 transition hover:border-brand-soft-border">
                    <Icon className="h-6 w-6 text-brand-primary" aria-hidden="true" />
                    <h3 className="mt-3 font-semibold text-ink">{title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{description}</p>
                  </CardArticle>
                </li>
              ))}
            </ul>
          </section>
        </main>
      </div>
    </div>
  );
}
