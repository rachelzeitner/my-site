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
        description="How many artisan loaves to bake tomorrow, written for the person who has to set the ovens."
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
        Lane 5 · for the person setting the ovens
      </p>
      <h1 className="mt-3 text-4xl font-bold">
        {choice.label}. Not {other.label}.
      </h1>
      <p data-capstone="recommendation" className="mt-4 max-w-prose text-lg text-muted">
        Put {choice.label} on the board for next {periodName}. I would not bake {other.label}.
        Yes, {other.label} pulls in more on a typical week. Leftover {item} are worth{" "}
        {dollars(salvage)} once you lock the door, and that bigger bake drops you under{" "}
        {dollars(atLeast)} more often than you said you could stand.
      </p>

      <ul className="mt-6 space-y-1 text-lg">
        <li>
          What I&apos;m picking:{" "}
          <strong data-capstone="action" className="text-accent">
            {answer.action}
          </strong>
          <span className="text-base text-muted"> ({choice.label})</span>
        </li>
        <li>
          Middle-of-the-road {periodName}:{" "}
          <strong data-capstone="typical-result" className="text-accent">
            {dollars(chosen.typical)}
          </strong>
        </li>
        <li>
          Times you miss {dollars(atLeast)}:{" "}
          <strong data-capstone="chance-short" className="text-accent">
            {in100(chosen.chanceShort)} in 100
          </strong>
        </li>
      </ul>

      <section className="mt-8">
        <h2 className="text-2xl font-bold">You really only have {probe.history.length} days</h2>
        <p className="mt-2 max-w-prose text-muted">
          {pastDemand}. That is not a vibe check. That is the entire list. 88 and 61 in the
          same week of notes. So the &quot;how many do we usually sell&quot; number is sitting
          on {basedOn} days, and it can still slide.
        </p>
        <HistoryChart history={probe.history} />
      </section>

      <section className="mt-8">
        <h2 className="text-2xl font-bold">The tempting bake vs the one that clears your floor</h2>
        <p className="mt-2 max-w-prose text-muted">
          You spend {dollars(unitCost)} to bake one, you get {dollars(salePrice)} if it sells,
          and {dollars(salvage)} if it does not. I ran next {periodName} 10,000 times both
          ways. The dashed line is your {dollars(atLeast)}. If a bake keeps crossing under
          that line, I do not care that the average looks prettier.
        </p>
        <OutcomeChart
          candidates={probe.candidates}
          outcomes={answer.outcomes}
          action={answer.action}
          atLeast={atLeast}
        />
        <ul className="mt-4 space-y-2 text-muted">
          <li>
            <strong className="text-ink">{choice.label}</strong> is the one I would actually
            bake. Most weeks you end around {dollars(chosen.typical)}. 9 weeks out of 10 you
            are somewhere between {dollars(chosen.low)} and {dollars(chosen.high)}. You miss
            the {dollars(atLeast)} on {in100(chosen.chanceShort)} weeks in 100.
          </li>
          <li>
            <strong className="text-ink">{other.label}</strong> is the one that looks like the
            win. Typical week is {dollars(otherOut.typical)}. Range is wider too:{" "}
            {dollars(otherOut.low)} to {dollars(otherOut.high)} in 9 weeks out of 10. You miss{" "}
            {dollars(atLeast)} on {in100(otherOut.chanceShort)} weeks in 100. You told me 1 in
            10 was the limit. This is past it, so I threw it out.
          </li>
        </ul>
      </section>

      <section className="mt-8">
        <h2 className="text-2xl font-bold">What I am actually adding up</h2>
        <p className="mt-2 max-w-prose text-muted">
          I pick a usual-day number, then let each of the {periodLength} days bounce around
          it. Sold bread pays. Unsold bread does not. You still paid to bake it. Add those{" "}
          {periodLength} days and that is the {periodName}. If a bake misses {dollars(atLeast)}{" "}
          more than {in100(probe.limit.maxChance)} weeks in 100, it is out. Whatever is left,
          I take the one with the better typical week. {choice.label} was the only one left.
        </p>
        <figure
          data-capstone="dag"
          data-nodes={probe.dag.nodes.length}
          className="mt-4 rounded-lg border border-line bg-surface p-4"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/capstone/inventory-dag.png"
            alt="Usual daily demand feeds each day's demand, which feeds the week's profit if you bake 62 a day or 88 a day."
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
        <h2 className="text-2xl font-bold">Would I bet my own week on this?</h2>
        <p data-capstone="uncertainty" className="mt-2 max-w-prose text-muted">
          Kind of, with a caveat. {basedOn} days ({pastDemand}) is thin. Another quiet week or
          another slam week and that usual-day number moves. I would still bake {choice.label}
          tomorrow because your own rule was {dollars(atLeast)}, 1 miss in 10, and this bake
          stays there. In the 10,000 weeks I ran, {choice.label} beat {other.label} only{" "}
          {in100(answer.chanceActionBeatsOther)} times out of 100. So {other.label} wins a lot
          of one-off weeks. It also dumps leftover bread and punches a hole in {dollars(atLeast)}
          too often. I am not picking the pretty average. I am picking the bake you can live
          with if next {periodName} is annoying.
        </p>
      </section>
    </main>
  );
}
