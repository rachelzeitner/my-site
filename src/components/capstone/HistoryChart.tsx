import type { Row } from "@/lib/capstone-helpers";

/** Past days of demand: the only hard numbers the bakery actually has. */
export function HistoryChart({ history }: { history: Row[] }) {
  const demands = history.map((row) => Number(row.demand));
  const max = Math.max(...demands, 1);

  return (
    <figure
      data-capstone="all-data-chart"
      data-points={history.length}
      className="mt-4 rounded-lg border border-line bg-surface p-4"
    >
      <div className="flex items-end gap-3" style={{ height: 160 }}>
        {history.map((row, i) => {
          const demand = Number(row.demand);
          const height = (demand / max) * 140;
          return (
            <div key={String(row.day ?? i)} className="flex flex-1 flex-col items-center justify-end">
              <span className="mb-1 text-xs tabular-nums text-muted">{demand}</span>
              <div
                className="w-full max-w-12 rounded-t bg-accent"
                style={{ height }}
                title={`Day ${row.day}: ${demand} loaves wanted`}
              />
              <span className="mt-1 text-xs text-muted">Day {String(row.day ?? i + 1)}</span>
            </div>
          );
        })}
      </div>
      <figcaption className="mt-3 text-sm text-muted">
        Loaves customers wanted on each past day. Four days is a short record: the next week
        can still swing around these.
      </figcaption>
    </figure>
  );
}
