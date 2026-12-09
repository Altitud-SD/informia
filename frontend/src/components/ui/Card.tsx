export function CardSection({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className={`rounded-xl border border-line-subtle bg-surface p-5 shadow-sm sm:p-6 ${className}`}
    >
      {children}
    </section>
  );
}

export function CardArticle({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <article className={`rounded-xl border border-line-subtle bg-surface shadow-sm ${className}`}>
      {children}
    </article>
  );
}
