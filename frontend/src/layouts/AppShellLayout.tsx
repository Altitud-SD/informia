import { Navbar } from "@/components/layout/Navbar";

export function AppShellLayout({
  userEmail,
  maxWidthClass = "max-w-6xl",
  paddingYClass = "py-8",
  children,
}: {
  userEmail?: string;
  maxWidthClass?: string;
  paddingYClass?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar userEmail={userEmail} />
      <main className={`mx-auto ${maxWidthClass} px-4 ${paddingYClass}`}>{children}</main>
    </div>
  );
}
