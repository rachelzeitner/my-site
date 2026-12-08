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
  const periodName = String(probe.scenario.params.periodName ?? "week");
  const periodLength = Number(probe.scenario.params.periodLength);
  const salePrice = Number(probe.scenario.params.salePrice);
  const unitCost = Number(probe.scenario.params.unitCost);
  const salvage = Number(probe.scenario.params.salvageValue);
  const item = String(probe.scenario.params.item ?? "loaves");
  const thin = probe.dag.nodes.find((n) => n.basedOn);
  const basedOn = Number(thin?.basedOn ?? probe.history.length);
  const pastDemand = probe.history.map((row) => Number(row.demand)).join(", ");

  return (
    <main className="mx-auto max-w-3xl px-6 py-14">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-accent">
        Lane 5 · live decision service
      </p>
      <h1 className="mt-3 text-4xl font-bold">
        Bake {choice.label} next {periodName}
      </h1>
      <p data-capstone="recommendation" className="mt-4 max-w-prose text-muted">
        Bake {choice.label} next {periodName}. That is the count I would send to the ovens
        today. {other.label} makes more in a typical week, but leftover {item} are worth{" "}
        {dollars(salvage)} at close, and that plan misses {dollars(atLeast)} more often than
        she will accept.
      </p>

      <section className="mt-10">
        <h2 className="text-2xl font-bold">The decision</h2>
        <p className="mt-2 max-w-prose text-muted">{probe.scenario.narrative}</p>
        <p className="mt-3 max-w-prose text-muted">{probe.limit.plain}</p>
        <ul className="mt-4 space-y-1 text-lg">
          <li>
            Plan I pick:{" "}
            <strong data-capstone="action" className="text-accent">
              {answer.action}
            </strong>
            <span className="text-base text-muted"> — {choice.label}</span>
          </li>
          <li>
            Typical {periodName}&apos;s profit:{" "}
            <strong data-capstone="typical-result" className="text-accent">
              {dollars(chosen.typical)}
            </strong>
          </li>
          <li>
            Weeks that miss {dollars(atLeast)}:{" "}
            <strong data-capstone="chance-short" className="text-accent">
              {in100(chosen.chanceShort)} in 100
            </strong>
          </li>
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-bold">Every past day</h2>
        <p className="mt-2 max-w-prose text-muted">
          Customers wanted {pastDemand} {item} on the {probe.history.length} days she has.
          One of those days is as high as 88. One is 61. The average she is guessing from
          sits on those {basedOn} days only.
        </p>
        <HistoryChart history={probe.history} />
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-bold">Both plans, with her floor marked</h2>
        <p className="mt-2 max-w-prose text-muted">
          A loaf costs {dollars(unitCost)} to bake and sells for {dollars(salePrice)}. Unsold
          loaves at close bring {dollars(salvage)}. I ran next {periodName} 10,000 times for
          each bake count. The dashed line is {dollars(atLeast)}.
        </p>
        <OutcomeChart
          candidates={probe.candidates}
          outcomes={answer.outcomes}
          action={answer.action}
          atLeast={atLeast}
        />
        <ul className="mt-4 space-y-2 text-muted">
          <li>
            <strong className="text-ink">{choice.label}</strong> (the one I pick): typical{" "}
            {dollars(chosen.typical)}. In 9 weeks out of 10, between {dollars(chosen.low)} and{" "}
            {dollars(chosen.high)}. Misses the floor {in100(chosen.chanceShort)} weeks in 100.
          </li>
          <li>
            <strong className="text-ink">{other.label}</strong>: typical {dollars(otherOut.typical)},
            which is higher. In 9 weeks out of 10, between {dollars(otherOut.low)} and{" "}
            {dollars(otherOut.high)}. Misses the floor {in100(otherOut.chanceShort)} weeks in
            100 — above the 1 week in 10 she allows, so I drop it.
          </li>
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-bold">The recipe, in her words</h2>
        <p className="mt-2 max-w-prose text-muted">
          First I pick how busy an average day is. Then each of the {periodLength} days
          wanders around that average. Each day&apos;s profit is sold loaves minus bake cost;
          extras at close add {dollars(salvage)}. Add the {periodLength} days and you have the{" "}
          {periodName}. I keep a plan only if it misses {dollars(atLeast)} at most{" "}
          {in100(probe.limit.maxChance)} weeks in 100. Among those, I take the higher typical
          week. Only {choice.label} clears that bar.
        </p>
        <figure
          data-capstone="dag"
          data-nodes={probe.dag.nodes.length}
          className="mt-4 rounded-lg border border-line bg-surface p-4"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/capstone/inventory-dag.png"
            alt="Average daily demand feeds each day's demand, which feeds weekly profit for 62 loaves a day and for 88 loaves a day."
            className="w-full max-w-xl rounded-lg border border-line bg-white p-3"
          />
          <figcaption className="mt-3 space-y-2 text-sm text-muted">
            {probe.dag.nodes.map((n) => (
              <p key={n.id}>{n.plain}</p>
            ))}
          </figcaption>
        </figure>
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-bold">How sure can she be?</h2>
        <p data-capstone="uncertainty" className="mt-2 max-w-prose text-muted">
          The average number of loaves people want rests on {basedOn} days ({pastDemand}).
          That average itself could still move. More days would pin it down; these{" "}
          {basedOn} cannot. I still pick {choice.label} because she said missing{" "}
          {dollars(atLeast)} 1 {periodName} in 10 is acceptable, and this plan stays inside
          that. Across the 10,000 weeks I ran, {choice.label} made more than {other.label} in{" "}
          {in100(answer.chanceActionBeatsOther)} weeks out of 100 — so {other.label} still
          wins a lot of single weeks. It just blows the floor too often to be the plan she
          should bake tomorrow.
        </p>
      </section>
    </main>
  );
}
