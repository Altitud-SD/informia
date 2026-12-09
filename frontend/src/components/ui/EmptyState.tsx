export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-dashed border-line bg-surface p-8 text-center sm:p-10">
      {icon && <div className="mx-auto mb-3 flex justify-center text-ink-muted">{icon}</div>}
      <p className="text-sm font-semibold text-ink-secondary">{title}</p>
      {description && <p className="mt-1 text-xs text-ink-muted">{description}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </section>
  );
}
