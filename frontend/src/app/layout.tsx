import type { Metadata } from "next";
import { AuthProvider } from "@/context/AuthContext";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://informia.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Informia — Asistente de Informes Psicopedagógicos",
    template: "%s | Informia",
  },
  description:
    "Plataforma clínica para psicopedagogos: estructurá baterías de tests, calculá baremos y redactá informes psicopedagógicos con asistencia de IA listos en Word.",
  applicationName: "Informia",
  keywords: [
    "informes psicopedagógicos",
    "psicopedagogía",
    "WISC-V",
    "BRIEF-2",
    "baremos psicopedagógicos",
    "evaluación neuropsicopedagógica",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "es_AR",
    url: "/",
    siteName: "Informia",
    title: "Informia — Asistente de Informes Psicopedagógicos",
    description:
      "Plataforma clínica para estructurar baterías de tests, entrecruzar resultados y exportar informes psicopedagógicos en Word.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Informia — Asistente de Informes Psicopedagógicos",
    description:
      "Cargá puntajes, entrecruzá áreas con tu criterio clínico y exportá informes listos en Word.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-canvas text-ink">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
