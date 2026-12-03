import { RUNS, draw, seededRandom, type CapstoneProbe } from "@/lib/capstone-helpers";

/**
 * Challenge 5: the simulation behind your decision service and your report.
 * Step 4 of the build guide ("Build Your Capstone", end of Lane 5 in the
 * course book) explains every line. Everything here is complete EXCEPT
 * simulateRun(), which is yours to write for the domain you chose.
 */

function ascii(expr: string): string {
  return expr.replace(/\u2212/g, "-").replace(/\u00d7/g, "*").replace(/\s+/g, " ").trim();
}

function sum(xs: number[]): number {
  return xs.reduce((a, b) => a + b, 0);
}

function asSeries(values: Record<string, number | number[]>, id: string): number[] {
  const v = values[id];
  if (!Array.isArray(v)) throw new Error(`recipe node "${id}" was not drawn for each day/week`);
  return v;
}

/** Work out a result node from its `compute` sentence. */
function evaluateCompute(raw: string, values: Record<string, number | number[]>): number {
  const s = ascii(raw);

  const pricing = /^\(([\d.]+)\s*-\s*([\d.]+)\)\s*\*\s*sum over the \d+ (?:days|weeks) of ([a-z0-9-]+)$/i.exec(s);
  if (pricing) {
    return (Number(pricing[1]) - Number(pricing[2])) * sum(asSeries(values, pricing[3]));
  }

  const channel = /^sum over the \d+ (?:days|weeks) of ([a-z0-9-]+)\s*-\s*(\d+)\s*\*\s*([\d.]+)$/i.exec(s);
  if (channel) {
    return sum(asSeries(values, channel[1])) - Number(channel[2]) * Number(channel[3]);
  }

  const staff = /^sum over the \d+ (?:days|weeks) of \(([a-z0-9-]+)\s*\+\s*([a-z0-9-]+)\)$/i.exec(s);
  if (staff) {
    const a = asSeries(values, staff[1]);
    const b = asSeries(values, staff[2]);
    return a.reduce((t, x, i) => t + x + b[i], 0);
  }

  const inventory = /^sum over the \d+ (?:days|weeks) of \((.+)\)$/i.exec(s);
  if (inventory) {
    const expr = inventory[1];
    const seriesId = Object.keys(values).find((k) => expr.includes(k) && Array.isArray(values[k]));
    if (!seriesId) throw new Error(`cannot find a daily series in compute: ${raw}`);
    const series = asSeries(values, seriesId);
    return series.reduce((tot, demand) => {
      const e = expr.split(seriesId).join(String(demand));
      const fn = new Function("min", "max", `"use strict"; return (${e});`);
      return tot + Number(fn(Math.min, Math.max));
    }, 0);
  }

  throw new Error(`cannot read compute "${raw}" (Step 4b of the build guide)`);
}

// TODO(yours): Step 4b of the build guide. Run the problem's recipe
// (probe.dag) once and return both options' results for that run, keyed by
// option id, for example { "shop-1": 4210, "shop-2": 4388 }.
//   - Draw every "once" node one time.
//   - Draw every "daily" or "weekly" node once per day or week of the period
//     (probe.scenario.params.periodLength), using the "once" value it is
//     centered on.
//   - Work out each "result" node as its `compute` text says.
// draw(probe, rand, id, center) does one draw for you.
export function simulateRun(probe: CapstoneProbe, rand: () => number): Record<string, number> | null {
  const period = Number(probe.scenario.params.periodLength);
  const values: Record<string, number | number[]> = {};

  for (const n of probe.dag.nodes) {
    if (n.repeat !== "once") continue;
    values[n.id] = draw(probe, rand, n.id);
  }

  for (const n of probe.dag.nodes) {
    if (n.repeat !== "daily" && n.repeat !== "weekly") continue;
    const meanId = typeof n.draw?.mean === "string" ? n.draw.mean : undefined;
    const center = meanId !== undefined ? Number(values[meanId]) : undefined;
    const series: number[] = [];
    for (let t = 0; t < period; t++) series.push(draw(probe, rand, n.id, center));
    values[n.id] = series;
  }

  const out: Record<string, number> = {};
  for (const n of probe.dag.nodes) {
    if (n.repeat !== "result" || !n.option) continue;
    out[n.option] = evaluateCompute(n.compute ?? "", values);
  }
  return out;
}

/**
 * Runs the recipe RUNS times and returns every option's list of results.
 * Seeded with the probe id, so the same problem always gives the same lists
 * (your report and your decide route see identical numbers).
 * Returns null until simulateRun() is written.
 */
export function simulateAll(probe: CapstoneProbe): Record<string, number[]> | null {
  const rand = seededRandom(probe.probeId);
  const results: Record<string, number[]> = {};
  for (const c of probe.candidates) results[c.id] = [];
  for (let i = 0; i < RUNS; i++) {
    const run = simulateRun(probe, rand);
    if (run === null) return null;
    for (const c of probe.candidates) {
      const v = run[c.id];
      if (typeof v !== "number" || !Number.isFinite(v)) {
        throw new Error(`simulateRun() gave no number for ${c.id} (Step 4b of the build guide)`);
      }
      results[c.id].push(v);
    }
  }
  return results;
}
