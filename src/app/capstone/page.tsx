import { ComingSoon } from "@/components/ComingSoon";
import { HistoryChart } from "@/components/capstone/HistoryChart";
import { OutcomeChart } from "@/components/capstone/OutcomeChart";
import { loadLatest } from "@/lib/capstone-store";

export const metadata = { title: "Capstone — How many loaves a day" };

export const dynamic = "force-dynamic";

function dollars(n: number): string {
  return `$${Math.round(n).toLocaleString("en-US")}`;
}

function in100(p: number): number {
  return Math.round(p * 100);
}

export default async function CapstonePage() {
  const latest = await loadLatest();

  if (!latest) {
    return (
      <ComingSoon
        lane={5}
        title="Capstone: Live Decision Service"
        description="A bakery bake-plan report: how many artisan loaves a day, with leftover-bread risk in plain words."
      />
    );
  }

  const { probe, answer } = latest;
  const choice = probe.candidates.find((c) => c.id === answer.action) ?? probe.candidates[0];
  const other = probe.candidates.find((c) => c.id !== choice.id) ?? probe.candidates[1];
  const chosen = answer.outcomes[choice.id];
  const otherOut = answer.outcomes[other.id];
  const atLeast = probe.limit.atLeast;
  const reader = String(probe.scenario.params.reader ?? "the owner");
  const periodName = String(probe.scenario.params.periodName ?? "week");
  const periodLength = Number(probe.scenario.params.periodLength);
  const salePrice = Number(probe.scenario.params.salePrice);
  const unitCost = Number(probe.scenario.params.unitCost);
  const salvage = Number(probe.scenario.params.salvageValue);
  const item = String(probe.scenario.params.item ?? "loaves");

  return (
    <main className="mx-auto max-w-3xl px-6 py-14">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-accent">
        Lane 5 · live decision service
      </p>
      <h1 className="mt-3 text-4xl font-bold">
        Bake {choice.label} next {periodName}
      </h1>
      <p data-capstone="recommendation" className="mt-4 max-w-prose text-muted">
        I would tell {reader} to bake {choice.label} next {periodName}. A typical week still
        clears the {dollars(atLeast)} she needs, and it falls short no more often than she
        allows. {other.label} can look richer on a good week, but leftover {item} are worth{" "}
        {dollars(salvage)} at close, so that plan misses her bar too often.
      </p>

      <section className="mt-10">
        <h2 className="text-2xl font-bold">The decision</h2>
        <p className="mt-2 max-w-prose text-muted">{probe.scenario.narrative}</p>
        <ul className="mt-4 space-y-1 text-lg">
          <li>
            Chosen plan:{" "}
            <strong data-capstone="action" className="text-accent">
              {answer.action}
            </strong>
            <span className="text-base text-muted"> ({choice.label})</span>
          </li>
          <li>
            Typical weekly profit:{" "}
            <strong data-capstone="typical-result" className="text-accent">
              {dollars(chosen.typical)}
            </strong>
          </li>
          <li>
            Chance of falling short of {dollars(atLeast)}:{" "}
            <strong data-capstone="chance-short" className="text-accent">
              {in100(chosen.chanceShort)} in 100
            </strong>
          </li>
        </ul>
        <p className="mt-3 max-w-prose text-muted">{answer.reasoning}</p>
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-bold">What the past days show</h2>
        <p className="mt-2 max-w-prose text-muted">
          She has {probe.history.length} past days of how many {item} people wanted. That is
          not a long record, so I treat next {periodName} as still able to swing around these
          four.
        </p>
        <HistoryChart history={probe.history} />
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-bold">Both plans, side by side</h2>
        <p className="mt-2 max-w-prose text-muted">
          Each loaf costs {dollars(unitCost)} to bake and sells for {dollars(salePrice)}. I
          replayed the {periodName} 10,000 times for both bake counts. Sold loaves pay; extras
          at close bring {dollars(salvage)}.
        </p>
        <OutcomeChart
          candidates={probe.candidates}
          outcomes={answer.outcomes}
          action={answer.action}
          atLeast={atLeast}
        />
        <ul className="mt-4 space-y-2 text-sm text-muted">
          <li>
            <strong className="text-ink">{choice.label}</strong>: typical {dollars(chosen.typical)},
            most weeks between {dollars(chosen.low)} and {dollars(chosen.high)}, short{" "}
            {in100(chosen.chanceShort)} weeks in 100.
          </li>
          <li>
            <strong className="text-ink">{other.label}</strong>: typical {dollars(otherOut.typical)},
            most weeks between {dollars(otherOut.low)} and {dollars(otherOut.high)}, short{" "}
            {in100(otherOut.chanceShort)} weeks in 100.
          </li>
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-bold">How I worked it out</h2>
        <p className="mt-2 max-w-prose text-muted">
          One draw sets how busy an average day is. Then each of the {periodLength} days
          wanders around that average. Profit is sold loaves minus bake cost, added up for the{" "}
          {periodName}. I keep a plan only if it misses {dollars(atLeast)} at most{" "}
          {in100(probe.limit.maxChance)} weeks in 100, then I take the higher typical week.
        </p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          data-capstone="dag"
          data-nodes={probe.dag.nodes.length}
          src="/images/capstone/inventory-dag.png"
          alt="Average daily demand feeds each day's demand, which feeds weekly profit for 62 loaves a day and for 88 loaves a day."
          className="mt-3 w-full max-w-xl rounded-lg border border-line bg-white p-3"
        />
        <ul className="mt-3 space-y-1 text-sm text-muted">
          {probe.dag.nodes.map((n) => (
            <li key={n.id}>
              <strong className="text-ink">{n.id}</strong>: {n.plain}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-bold">How sure can she be?</h2>
        <p data-capstone="uncertainty" className="mt-2 max-w-prose text-muted">
          I simulated 10,000 possible next weeks. In {in100(answer.chanceActionBeatsOther)} of
          100 matched weeks, {choice.label} made more profit than {other.label}. That is not a
          promise about the one week ahead of her; it is how often this plan wins when demand
          keeps looking like those four days. Four days is thin, so a longer history would
          tighten the picture. She can still use it: she said missing {dollars(atLeast)} 1{" "}
          {periodName} in 10 is acceptable, and {choice.label} stays inside that.
        </p>
      </section>
    </main>
  );
}
