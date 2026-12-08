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
    <main className="mx-auto max-w-3xl px-6 py-10">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-accent">
        A note for the bakery owner
      </p>
      <h1 className="mt-3 text-4xl font-bold">
        Bake {choice.label} next {periodName}
      </h1>
      <p data-capstone="recommendation" className="mt-4 max-w-prose text-lg text-muted">
        Bake {choice.label} next {periodName}. That is the count to send to the ovens tomorrow.
        You need {dollars(atLeast)} profit, and you can miss that 1 {periodName} in 10 — not
        more. {other.label} usually makes more money, but leftover {item} are worth{" "}
        {dollars(salvage)} at close, so that count misses your {dollars(atLeast)} too often.
      </p>

      <ul className="mt-6 space-y-1 text-lg">
        <li>
          Bake plan:{" "}
          <strong data-capstone="action" className="text-accent">
            {answer.action}
          </strong>
          <span className="text-base text-muted"> — {choice.label}</span>
        </li>
        <li>
          A typical {periodName}&apos;s profit:{" "}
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

      <section className="mt-8">
        <h2 className="text-2xl font-bold">Your last {probe.history.length} days</h2>
        <p className="mt-2 max-w-prose text-muted">
          People wanted {pastDemand} {item}. That is every day you have. One day hit 88. One
          day was 61. The &quot;usual day&quot; you are guessing from rests on these {basedOn}{" "}
          days only.
        </p>
        <HistoryChart history={probe.history} />
      </section>

      <section className="mt-8">
        <h2 className="text-2xl font-bold">
          {choice.label} vs {other.label}
        </h2>
        <p className="mt-2 max-w-prose text-muted">
          Each loaf costs {dollars(unitCost)} to bake and sells for {dollars(salePrice)}.
          Anything left at close brings {dollars(salvage)}. I replayed next {periodName}{" "}
          10,000 times for both counts. The dashed line is the {dollars(atLeast)} you said you
          need.
        </p>
        <OutcomeChart
          candidates={probe.candidates}
          outcomes={answer.outcomes}
          action={answer.action}
          atLeast={atLeast}
        />
        <ul className="mt-4 space-y-2 text-muted">
          <li>
            <strong className="text-ink">{choice.label}</strong> — bake this. Typical week{" "}
            {dollars(chosen.typical)}. In 9 weeks out of 10 you land between{" "}
            {dollars(chosen.low)} and {dollars(chosen.high)}. You miss {dollars(atLeast)} on{" "}
            {in100(chosen.chanceShort)} weeks in 100.
          </li>
          <li>
            <strong className="text-ink">{other.label}</strong> — skip this. Typical week{" "}
            {dollars(otherOut.typical)}, which is higher. In 9 weeks out of 10 you land between{" "}
            {dollars(otherOut.low)} and {dollars(otherOut.high)}. You miss {dollars(atLeast)} on{" "}
            {in100(otherOut.chanceShort)} weeks in 100, which is more than the 1 week in 10 you
            said you can live with.
          </li>
        </ul>
      </section>

      <section className="mt-8">
        <h2 className="text-2xl font-bold">How a week is worked out</h2>
        <p className="mt-2 max-w-prose text-muted">
          Start with how busy a usual day is. Then each of the {periodLength} days wanders
          around that. Sold loaves pay {dollars(salePrice)}; extras at close add{" "}
          {dollars(salvage)}; you still paid {dollars(unitCost)} to bake each one. Add the{" "}
          {periodLength} days and you have the {periodName}&apos;s profit. Keep a count only if
          it misses {dollars(atLeast)} at most {in100(probe.limit.maxChance)} weeks in 100.
          Then take the count with the better typical week. Only {choice.label} makes that cut.
        </p>
        <figure
          data-capstone="dag"
          data-nodes={probe.dag.nodes.length}
          className="mt-4 rounded-lg border border-line bg-surface p-4"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/capstone/inventory-dag.png"
            alt="How busy a usual day is feeds each day's demand, which feeds the week's profit at 62 loaves a day and at 88 loaves a day."
            className="w-full max-w-xl rounded-lg border border-line bg-white p-3"
          />
          <figcaption className="mt-3 space-y-2 text-sm text-muted">
            {probe.dag.nodes.map((n) => (
              <p key={n.id}>{n.plain}</p>
            ))}
          </figcaption>
        </figure>
      </section>

      <section className="mt-8">
        <h2 className="text-2xl font-bold">How sure can you be?</h2>
        <p data-capstone="uncertainty" className="mt-2 max-w-prose text-muted">
          You only have {basedOn} days ({pastDemand}). The usual-day guess can still move; more
          days at the counter would pin it down. I still say bake {choice.label} because you
          set the rule: missing {dollars(atLeast)} 1 {periodName} in 10 is acceptable, and this
          count stays inside that. Across 10,000 possible next weeks, {choice.label} made more
          than {other.label} in {in100(answer.chanceActionBeatsOther)} weeks out of 100. So{" "}
          {other.label} still wins a lot of single weeks. It just leaves you under{" "}
          {dollars(atLeast)} too often to be tomorrow&apos;s bake.
        </p>
      </section>
    </main>
  );
}
