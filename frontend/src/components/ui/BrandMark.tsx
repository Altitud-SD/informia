export function BrandMark({
  size = "sm",
  subtitle,
}: {
  size?: "sm" | "md";
  subtitle?: string;
}) {
  const iconDimensions =
    size === "md" ? "h-9 w-9 text-base rounded-xl" : "h-8 w-8 text-sm rounded-lg";
  const titleSize = size === "md" ? "text-xl font-bold" : "text-lg font-semibold";

  return (
    <span className="inline-flex items-center gap-2.5 text-ink">
      <span
        className={`bg-brand-gradient flex shrink-0 items-center justify-center font-bold text-ink-inverse shadow-sm ${iconDimensions}`}
        aria-hidden="true"
      >
        In
      </span>
      <span>
        <span className={`block tracking-tight ${titleSize}`}>Informia</span>
        {subtitle && <span className="block text-xs font-normal text-ink-muted">{subtitle}</span>}
      </span>
    </span>
  );
}
