import { Navbar } from "@/components/layout/Navbar";

export function AppShellLayout({
  userEmail,
  maxWidthClass = "max-w-6xl",
  paddingYClass = "py-6 sm:py-8",
  children,
}: {
  userEmail?: string;
  maxWidthClass?: string;
  paddingYClass?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-canvas">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-lg focus:bg-brand-cta focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-ink-inverse"
      >
        Saltar al contenido principal
      </a>
      <Navbar userEmail={userEmail} />
      <main id="main-content" tabIndex={-1} className={`mx-auto ${maxWidthClass} px-4 ${paddingYClass}`}>
        {children}
      </main>
    </div>
  );
}
