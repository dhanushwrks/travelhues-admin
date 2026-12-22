"use client";

import { useState } from "react";

import { Notice, PrimaryButton, QuietButton, Field, controlClass } from "@/components/fields";
import { Icon } from "@/components/icon";
import { Badge, Card, Loading, Modal, PageHead, Tabs } from "@/components/page-parts";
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
  const [editing, setEditing] = useState<TripCost | null>(null);
  const due = data?.rules.filter((row) => row.due).length;

  const save = async (country: string, perDay: number[] | null) => {
    await run(async () => ({ rules: data!.rules, costs: await adminApi.saveTripCost(country, perDay) }), `Saved ${country}`);
    setEditing(null);
  };

  return (
    <div className="grid gap-5">
      <PageHead title="Costs and visas">What the app tells travellers a country costs, and how fresh its visa rules are.</PageHead>
      <Tabs
        tabs={[
          { id: "costs", label: "Trip costs" },
          { id: "rules", label: "Visa rules to check", count: due },
        ]}
        value={view}
        onChange={setView}
      />
      <Notice error={error} saved={saved} />
      {!data && !error ? <Loading /> : null}
      {data && view === "costs" ? (
        <Card
          flush
          title="A day in each country"
          description="Rupees for one person sharing a room: the stay, food, getting around and tickets. No flights or visas. These are our own estimates, never a partner’s price."
        >
          <div className="relative overflow-x-auto border-t border-line">
            <table className="w-full min-w-[680px] text-left tabular-nums">
              <thead className="text-xs text-muted">
                <tr>
                  <th className="px-5 py-2.5 font-medium">Country</th>
                  {levels.map((level) => (
                    <th key={level} className="px-3 py-2.5 text-right font-medium">
                      {level}
                    </th>
                  ))}
                  <th className="px-3 py-2.5 text-right font-medium">A trip from</th>
                  <th className="px-5 py-2.5">
                    <span className="sr-only">Change</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.costs.map((row) => (
                  <tr key={row.country} className="border-t border-line hover:bg-canvas">
                    <th scope="row" className="px-5 py-2 font-medium">
                      <span className="flex items-center gap-2">
                        {row.country}
                        {row.changed ? <Badge tone="warn">Changed</Badge> : null}
                      </span>
                    </th>
                    {row.perDay.map((value, i) => (
                      <td key={levels[i]} className="px-3 py-2 text-right">
                        {rupees(value)}
                      </td>
                    ))}
                    <td className="px-3 py-2 text-right text-muted">
                      {rupees(row.totals[0])} for {row.days} days
                    </td>
                    <td className="px-5 py-2 text-right">
                      <QuietButton type="button" aria-label={`Change costs for ${row.country}`} onClick={() => setEditing(row)}>
                        Change
                      </QuietButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}
      {data && view === "rules" ? (
        <Card
          flush
          title="Rules for an Indian passport"
          description="Rules are changed in the server’s code, with the official page beside them, so nobody can publish a wrong visa rule by accident. Check a country again after 60 days."
        >
          <ul className="divide-y divide-line border-t border-line">
            {[...data.rules]
              .sort((a, b) => Number(b.due) - Number(a.due))
              .map((row) => (
                <li key={row.country} className="grid gap-x-6 gap-y-2 px-5 py-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                  <div className="grid content-start gap-0.5">
                    <span className="flex items-center gap-2">
                      <span className="font-medium">{row.country}</span>
                      {!row.written ? <Badge tone="danger">Not written</Badge> : row.due ? <Badge tone="warn">Check again</Badge> : <Badge tone="good">Up to date</Badge>}
                    </span>
                    <span className="text-[13px] text-muted">
                      {row.written ? row.headline : "The app sends travellers to the embassy site instead."}
                      {row.checkedOn ? `. Checked ${day(row.checkedOn)}` : ""}
                    </span>
                  </div>
                  <div className="grid content-start gap-1 text-[13px]">
                    {row.sources.map((source) => (
                      <a key={source.url} href={source.url} className="flex w-fit items-center gap-1 text-data hover:underline" target="_blank" rel="noreferrer">
                        {source.label}
                        <Icon name="external" className="size-3.5" />
                      </a>
                    ))}
                  </div>
                </li>
              ))}
          </ul>
        </Card>
      ) : null}
      {editing ? <CostForm row={editing} pending={pending} onClose={() => setEditing(null)} onSave={(perDay) => save(editing.country, perDay)} /> : null}
    </div>
  );
}

function CostForm({ row, pending, onClose, onSave }: { row: TripCost; pending: boolean; onClose: () => void; onSave: (perDay: number[] | null) => void }) {
  const [values, setValues] = useState(row.perDay.map(String));
  const [low, mid, high] = values.map(Number);
  const wrong = low >= mid || mid >= high;
  return (
    <Modal title={`${row.country}, a day`} onClose={onClose}>
      <form
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          onSave(values.map(Number));
        }}
      >
        <p className="text-muted">Rupees for one person. The app shows the new amounts at once.</p>
        <div className="grid grid-cols-3 gap-3">
          {levels.map((level, i) => (
            <Field key={level} label={level}>
              <input type="number" min={500} max={500000} className={controlClass} value={values[i]} onChange={(event) => setValues(values.map((value, at) => (at === i ? event.target.value : value)))} required />
            </Field>
          ))}
        </div>
        {wrong ? <p className="text-[13px] text-danger">Each level has to cost more than the one before.</p> : null}
        <div className="flex flex-wrap justify-end gap-2">
          {row.changed ? (
            <QuietButton type="button" disabled={pending} onClick={() => onSave(null)}>
              Back to {row.ours.map(rupees).join(", ")}
            </QuietButton>
          ) : null}
          <PrimaryButton type="submit" disabled={pending || wrong}>
            Save
          </PrimaryButton>
        </div>
      </form>
    </Modal>
  );
}
