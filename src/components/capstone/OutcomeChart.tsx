import type { Outcome } from "@/lib/capstone-helpers";

function dollars(n: number): string {
  return `$${Math.round(n).toLocaleString("en-US")}`;
}

/**
 * One row per bake plan. The bar is where 90 of 100 simulated weeks land;
 * the tick is the typical week; the dashed line is the profit she needs.
 */
export function OutcomeChart({
  candidates,
  outcomes,
  action,
  atLeast,
}: {
  candidates: { id: string; label: string }[];
  outcomes: Record<string, Outcome>;
  action: string;
  atLeast: number;
}) {
  const lows = candidates.map((c) => outcomes[c.id].low);
  const highs = candidates.map((c) => outcomes[c.id].high);
  const minV = Math.min(atLeast, ...lows);
  const maxV = Math.max(atLeast, ...highs);
  const pad = (maxV - minV) * 0.08 || 1;
  const lo = minV - pad;
  const hi = maxV + pad;
  const x = (v: number) => ((v - lo) / (hi - lo)) * 560 + 40;

  const width = 640;
  const rowH = 56;
  const height = 36 + candidates.length * rowH;

  return (
    <figure data-capstone="outcome-chart" className="mt-4 rounded-lg border border-line bg-surface p-4">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Typical weekly profit and the range of most weeks, for both bake plans"
        className="w-full"
      >
        {candidates.map((c, i) => {
          const o = outcomes[c.id];
          const y = 28 + i * rowH;
          const best = c.id === action;
          const x1 = x(o.low);
          const x2 = x(o.high);
          const xt = x(o.typical);
          return (
            <g key={c.id}>
              <text x={40} y={y - 12} fontSize={12} fill={best ? "#155e8f" : "#5b6b7b"}>
                {c.label}
                {best ? " (recommended)" : ""}
              </text>
              <rect x={x1} y={y} width={Math.max(2, x2 - x1)} height={10} rx={4} fill="#155e8f" opacity={best ? 0.85 : 0.4} />
              <rect x={xt - 2} y={y - 4} width={4} height={18} fill="#1c2733" />
              <text x={xt} y={y + 28} textAnchor="middle" fontSize={11} fill="#5b6b7b">
                typical {dollars(o.typical)}
              </text>
            </g>
          );
        })}
        <line
          x1={x(atLeast)}
          x2={x(atLeast)}
          y1={8}
          y2={height - 8}
          stroke="#5b6b7b"
          strokeDasharray="4 4"
          strokeWidth={1.5}
        />
        <text x={x(atLeast) + 6} y={14} fontSize={10} fill="#5b6b7b">
          needs {dollars(atLeast)}
        </text>
      </svg>
      <figcaption className="mt-3 text-sm text-muted">
        Each bar covers 90 of 100 simulated weeks. The dark tick is the middle week. The dashed
        line is the ${Math.round(atLeast).toLocaleString("en-US")} she needs to clear.
      </figcaption>
    </figure>
  );
}
