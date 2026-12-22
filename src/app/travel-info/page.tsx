"use client";

import { useState } from "react";

import { Notice, PrimaryButton, QuietButton, controlClass } from "@/components/fields";
import { PageHead, Tabs } from "@/components/page-parts";
import { adminApi } from "@/lib/api";
import { day, rupees } from "@/lib/format";
import type { TripCost } from "@/lib/types";
import { useDesk } from "@/lib/use-desk";

const levels = ["Budget", "Comfort", "Luxury"];

const load = async () => {
  const [costs, rules] = await Promise.all([adminApi.tripCosts(), adminApi.entryRules()]);
  return { costs, rules };
};

export default function TravelInfoPage() {
  const { data, error, saved, pending, run } = useDesk(load);
  const [view, setView] = useState<"costs" | "rules">("costs");
  const [editing, setEditing] = useState("");
  const due = data?.rules.filter((row) => row.due) ?? [];

  const save = async (country: string, perDay: number[] | null) => {
    const ok = await run(async () => ({ rules: data!.rules, costs: await adminApi.saveTripCost(country, perDay) }), `Saved ${country}`);
    if (ok) setEditing("");
  };

  return (
    <div className="grid gap-8">
      <PageHead title="Costs and visas">What the app tells travellers a country costs, and how fresh its visa rules are.</PageHead>
      <Tabs
        tabs={[
          { id: "costs", label: "Trip costs" },
          { id: "rules", label: due.length > 0 ? `Visa rules, ${due.length} to check` : "Visa rules" },
        ]}
        value={view}
        onChange={setView}
      />
      <Notice error={error} saved={saved} />
      {!data && !error ? <p className="text-sm">Loading</p> : null}
      {data && view === "costs" ? (
        <section className="grid gap-4">
          <p className="max-w-lg text-sm leading-6 text-ink/75">
            Rupees for one person for one day, sharing a room: the stay, food, getting around and tickets. No flights or visas.
            These are our own estimates, never a partner’s price.
          </p>
          <ul className="divide-y divide-line border-y border-line">
            {data.costs.map((row) =>
              editing === row.country ? (
                <CostForm key={row.country} row={row} pending={pending} onCancel={() => setEditing("")} onSave={(perDay) => void save(row.country, perDay)} />
              ) : (
                <li key={row.country} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-4">
                  <div className="grid gap-0.5">
                    <h2 className="text-lg">{row.country}</h2>
                    <p className="text-sm text-ink/70">
                      {row.days} days from {rupees(row.totals[0])}
                      {row.changed ? ", changed here" : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 text-sm tabular-nums">
                    <span>{row.perDay.map(rupees).join(" / ")} a day</span>
                    <QuietButton type="button" aria-label={`Change costs for ${row.country}`} onClick={() => setEditing(row.country)}>
                      Change
                    </QuietButton>
                  </div>
                </li>
              ),
            )}
          </ul>
        </section>
      ) : null}
      {data && view === "rules" ? (
        <section className="grid gap-4">
          <p className="max-w-lg text-sm leading-6 text-ink/75">
            For an Indian passport. Rules are changed in the server’s code, with the official page beside them, so nobody can
            publish a wrong visa rule by accident. Check a country again after 60 days.
          </p>
          <ul className="divide-y divide-line border-y border-line">
            {[...data.rules]
              .sort((a, b) => Number(b.due) - Number(a.due))
              .map((row) => (
                <li key={row.country} className="grid gap-1 py-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="text-lg">{row.country}</h2>
                    <span className={`text-sm ${row.due ? "text-red" : "text-ink/70"}`}>
                      {!row.written ? "Not written yet" : row.due ? "Check again" : "Up to date"}
                    </span>
                  </div>
                  <p className="text-sm">{row.headline}</p>
                  <p className="text-sm text-ink/70">
                    {row.checkedOn ? `Checked ${day(row.checkedOn)}` : "The app sends travellers to the embassy site instead."}
                  </p>
                  {row.sources.length > 0 ? (
                    <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                      {row.sources.map((source) => (
                        <a key={source.url} href={source.url} className="underline" target="_blank" rel="noreferrer">
                          {source.label}
                        </a>
                      ))}
                    </p>
                  ) : null}
                </li>
              ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function CostForm({ row, pending, onCancel, onSave }: { row: TripCost; pending: boolean; onCancel: () => void; onSave: (perDay: number[] | null) => void }) {
  const [values, setValues] = useState(row.perDay.map(String));
  return (
    <li className="py-4">
      <form
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          onSave(values.map(Number));
        }}
      >
        <h2 className="text-lg">{row.country}, a day</h2>
        <div className="grid max-w-lg grid-cols-3 gap-3">
          {levels.map((level, i) => (
            <label key={level} className="grid gap-1.5 text-sm">
              {level}
              <input
                type="number"
                min={500}
                max={500000}
                className={controlClass}
                value={values[i]}
                onChange={(event) => setValues(values.map((value, at) => (at === i ? event.target.value : value)))}
                required
              />
            </label>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <PrimaryButton type="submit" disabled={pending}>
            Save
          </PrimaryButton>
          <QuietButton type="button" onClick={onCancel}>
            Cancel
          </QuietButton>
          {row.changed ? (
            <QuietButton type="button" disabled={pending} onClick={() => onSave(null)}>
              Back to {row.ours.map(rupees).join(" / ")}
            </QuietButton>
          ) : null}
        </div>
      </form>
    </li>
  );
}
