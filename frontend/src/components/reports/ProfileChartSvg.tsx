"use client";

import type { ChartSeriesPoint } from "@/types";

export function ProfileChartSvg({ series }: { series: ChartSeriesPoint[] }) {
  if (!series || series.length < 2) return null;

  const width = 560;
  const height = 180;
  const padX = 36;
  const padY = 22;
  const minVal = 40;
  const maxVal = 160;

  const yFor = (val: number) => {
    const clamped = Math.max(minVal, Math.min(maxVal, val));
    const ratio = (clamped - minVal) / (maxVal - minVal);
    return height - padY - ratio * (height - padY * 2);
  };

  const stepX = (width - padX * 2) / Math.max(series.length - 1, 1);
  const points = series.map((item, idx) => ({
    x: padX + idx * stepX,
    y: yFor(item.value),
    ...item,
  }));

  const polyline = points.map((p) => `${p.x},${p.y}`).join(" ");

  return (
    <figure className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
      <figcaption className="mb-1 text-xs font-medium text-slate-600">
        Vista previa del perfil de índices compuestos
      </figcaption>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Gráfico de perfil de índices compuestos"
        className="w-full max-w-xl"
      >
        <rect
          x={padX}
          y={yFor(109)}
          width={width - padX * 2}
          height={yFor(90) - yFor(109)}
          fill="#22c55e"
          opacity={0.1}
        />
        <line
          x1={padX}
          x2={width - padX}
          y1={yFor(100)}
          y2={yFor(100)}
          stroke="#468486"
          strokeWidth={1}
          strokeDasharray="4 4"
        />
        <polyline fill="none" stroke="#468486" strokeWidth={2.5} points={polyline} />
        {points.map((point) => (
          <g key={point.label}>
            <circle cx={point.x} cy={point.y} r={4.5} fill="#468486" />
            <text
              x={point.x}
              y={point.y - 9}
              textAnchor="middle"
              fontSize="11"
              fontWeight="600"
              fill="#0f172a"
            >
              {point.value}
            </text>
            <text x={point.x} y={height - 4} textAnchor="middle" fontSize="11" fill="#475569">
              {point.label}
            </text>
          </g>
        ))}
      </svg>
    </figure>
  );
}
