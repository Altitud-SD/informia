import Link from "next/link";
import { redirect } from "next/navigation";
import { ClipboardCheck, FileSpreadsheet, ShieldCheck, Sparkles } from "lucide-react";
import { createServerSupabase } from "@/lib/supabase/server";

export default async function HomePage() {
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    const supabase = await createServerSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      redirect("/dashboard");
    }
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-slate-50 to-brand-50/40">
      <div className="mx-auto max-w-5xl px-6 py-16">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 font-semibold text-slate-900">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-700 font-bold text-white">
              In
            </span>
            <span className="text-xl tracking-tight">Informia</span>
          </div>
          <Link
            href="/login"
            className="rounded-lg bg-brand-700 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-brand-800"
          >
            Ingresar
          </Link>
        </div>

        <section className="mt-16 max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-100 px-3 py-1 text-xs font-medium text-brand-800">
            Para profesionales de Psicopedagogía
          </span>
          <h1 className="mt-4 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Informes psicopedagógicos precisos, con tu criterio clínico y en mucho menos tiempo.
          </h1>
          <p className="mt-4 text-lg text-slate-600">
            Cargá los datos del paciente, los puntajes de tu batería de tests y tu percepción clínica.
            Informia clasifica los baremos, entrecruza las áreas con IA y exporta el informe listo en Word.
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

        <section className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <FileSpreadsheet className="h-6 w-6 text-brand-700" />
            <h2 className="mt-3 font-semibold text-slate-900">Baterías precargadas</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              WISC-V, WPPSI-IV, WAIS-IV, BRIEF-2, SNAP-IV, DIVA-5, d2, VMI, ENFEN, CUMANIN/ES, PROLEXIA y Vineland.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <ClipboardCheck className="h-6 w-6 text-brand-700" />
            <h2 className="mt-3 font-semibold text-slate-900">Cálculo exacto</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Calcula edad cronológica, rangos normativos y gráficos de perfil sin errores de copiar y pegar.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <ShieldCheck className="h-6 w-6 text-brand-700" />
            <h2 className="mt-3 font-semibold text-slate-900">Privacidad clínica</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Anonimización automática de nombres y escuelas antes de consultar la IA, y datos aislados por profesional.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <Sparkles className="h-6 w-6 text-brand-700" />
            <h2 className="mt-3 font-semibold text-slate-900">Listo en Word (.docx)</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Editá cada sección o regenerala con una indicación puntual, y descargá el documento con tablas y firma.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
