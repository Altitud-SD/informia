"use client";

export function ProfileChartSvg({ series }: { series: { label: string; value: number }[] }) {
  if (series.length < 2) return null;

  const w = 460;
  const h = 150;
  const padX = 36;
  const padY = 18;
  const minY = 40;
  const maxY = 160;

  const toX = (idx: number) =>
    padX + (idx * (w - padX * 2)) / Math.max(1, series.length - 1);
  const toY = (val: number) => {
    const clamped = Math.max(minY, Math.min(maxY, val));
    return h - padY - ((clamped - minY) / (maxY - minY)) * (h - padY * 2);
  };

  const points = series.map((s, i) => `${toX(i)},${toY(s.value)}`).join(" ");
  const bandTop = toY(109);
  const bandBottom = toY(90);

  return (
    <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3">
      <p className="mb-1 text-xs font-semibold text-slate-600">Vista previa del perfil cognitivo</p>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full max-w-md">
        <rect
          x={padX}
          y={bandTop}
          width={w - padX * 2}
          height={Math.max(2, bandBottom - bandTop)}
          fill="#deecec"
          opacity={0.45}
        />
        <line x1={padX} y1={toY(100)} x2={w - padX} y2={toY(100)} stroke="#94a3b8" strokeDasharray="4 3" />
        <polyline fill="none" stroke="#468486" strokeWidth="2.5" points={points} />
        {series.map((s, i) => {
          const cx = toX(i);
          const cy = toY(s.value);
          return (
            <g key={s.label}>
              <circle cx={cx} cy={cy} r="4" fill="#468486" />
              <text x={cx} y={cy - 8} textAnchor="middle" fontSize="10" fontWeight="bold" fill="#2e5658">
                {s.value}
              </text>
              <text x={cx} y={h - 3} textAnchor="middle" fontSize="9.5" fill="#475569">
                {s.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
