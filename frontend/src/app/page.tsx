import Link from "next/link";
import { redirect } from "next/navigation";
import { ClipboardCheck, FileSpreadsheet, ShieldCheck, Sparkles } from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";
import { CardArticle } from "@/components/ui/Card";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { createServerSupabase } from "@/lib/supabase/server";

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
    const supabase = await createServerSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      redirect("/dashboard");
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-brand-50/40">
      <div className="mx-auto max-w-5xl px-6 py-16">
        <header className="flex items-center justify-between">
          <BrandMark size="md" />
          <nav aria-label="Acceso">
            <Link
              href="/login"
              className="rounded-lg bg-brand-700 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-brand-800"
            >
              Ingresar
            </Link>
          </nav>
        </header>

        <main>
          <section className="mt-16 max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-100 px-3 py-1 text-xs font-medium text-brand-800">
              Para profesionales de Psicopedagogía
            </span>
            <h1 className="mt-4 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              Informes psicopedagógicos precisos, con tu criterio clínico y en mucho menos tiempo.
            </h1>
            <p className="mt-4 text-lg text-slate-600">
              Cargá los datos del paciente, los puntajes de tu batería de tests y tu percepción
              clínica. Informia clasifica los baremos, entrecruza las áreas con IA y exporta el
              informe listo en Word.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/login"
                className="rounded-lg bg-brand-700 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-800"
              >
                Comenzar ahora
              </Link>
            </div>
          </section>

          <section aria-label="Funcionalidades principales" className="mt-16">
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {HOME_FEATURES.map(({ Icon, title, description }) => (
                <li key={title}>
                  <CardArticle className="h-full p-5">
                    <Icon className="h-6 w-6 text-brand-700" aria-hidden="true" />
                    <h2 className="mt-3 font-semibold text-slate-900">{title}</h2>
                    <p className="mt-1.5 text-sm text-slate-600">{description}</p>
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
