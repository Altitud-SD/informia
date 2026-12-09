"use client";

export function WorkspaceLayout({
  header,
  navigation,
  alert,
  children,
}: {
  header: React.ReactNode;
  navigation: React.ReactNode;
  alert?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-6">
      {header}
      {navigation}
      {alert}
      <div>{children}</div>
    </section>
  );
}
