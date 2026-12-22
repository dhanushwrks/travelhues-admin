"use client";

import { useEffect, useState } from "react";

import { CommissionImport } from "@/components/commission-import";
import { adminApi } from "@/lib/api";
import type { CommissionTotal, PartnerCommission, PartnerOverview } from "@/lib/types";

const spans = [7, 30, 90];

const surfaceNames: Record<string, string> = {
  "find-flights": "Find flights",
  "find-stay": "Find a stay",
  bookings: "Bookings",
  item: "Trip item details",
  "add-to-day": "Add to a day",
  "before-you-go": "Before you go",
  home: "Home, things to do",
  unknown: "Not named",
};

export default function PartnersPage() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<PartnerOverview | null>(null);
  const [latest, setLatest] = useState<PartnerCommission[]>([]);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.all([adminApi.partners(days), adminApi.commissions()])
      .then(([overview, commissions]) => {
        if (!active) return;
        setData(overview);
        setLatest(commissions);
        setError("");
      })
      .catch((caught: unknown) => {
        if (active) setError(caught instanceof Error ? caught.message : "Could not load partners");
      });
    return () => {
      active = false;
    };
  }, [days, version]);

  const clicks = data?.partners.reduce((sum, row) => sum + row.clicks, 0) ?? 0;

  return (
    <div className="grid gap-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-1">
          <h1 className="text-3xl font-medium tracking-tight">Partners</h1>
          <p className="max-w-lg text-sm text-ink/75">
            Taps on booking links in the app and on the website, and what partners paid for them.
          </p>
        </div>
        <label className="flex items-center gap-2 text-sm">
          Show
          <select
            className="rounded-md border border-line bg-paper px-3 py-2"
            value={days}
            onChange={(event) => setDays(Number(event.target.value))}
          >
            {spans.map((span) => (
              <option key={span} value={span}>
                last {span} days
              </option>
            ))}
          </select>
        </label>
      </div>
      {error ? <p className="text-sm text-red">{error}</p> : null}
      {!data && !error ? <p className="text-sm">Loading partners</p> : null}
      {data ? (
        <>
          <section className="grid gap-3">
            <h2 className="text-xl font-medium">By partner</h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="text-ink/70">
                  <tr className="border-b border-line">
                    <th className="py-2 pr-4 font-normal">Partner</th>
                    <th className="py-2 pr-4 text-right font-normal">Clicks</th>
                    <th className="py-2 pr-4 text-right font-normal">Bookings</th>
                    <th className="py-2 pr-4 text-right font-normal">Pending</th>
                    <th className="py-2 pr-4 text-right font-normal">Confirmed</th>
                    <th className="py-2 text-right font-normal">Cancelled</th>
                  </tr>
                </thead>
                <tbody className="align-top tabular-nums">
                  {data.partners.map((row) => (
                    <tr key={row.key} className="border-b border-line">
                      <td className="py-3 pr-4">
                        <span className="block text-base">{row.name}</span>
                        <span className="block text-ink/70">
                          {row.connected ? "Earning" : `Not earning yet. Needs ${row.settings.join(" or ")}`}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-right">{row.clicks}</td>
                      <td className="py-3 pr-4 text-right">{row.commissions.reduce((sum, item) => sum + item.bookings, 0)}</td>
                      <Money totals={row.commissions} state="pending" />
                      <Money totals={row.commissions} state="confirmed" />
                      <Money totals={row.commissions} state="cancelled" last />
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-sm text-ink/70">
              Clicks are from the last {data.days} days. Commissions are everything imported so far.
              The settings go in the server’s own settings file, never here.
            </p>
          </section>
          <section className="grid gap-3">
            <h2 className="text-xl font-medium">By screen</h2>
            {data.surfaces.length === 0 ? <p className="text-sm text-ink/70">No clicks in this time.</p> : null}
            <ul className="grid gap-2 text-sm">
              {data.surfaces.map((row) => (
                <li key={row.surface} className="grid grid-cols-[minmax(0,12rem)_minmax(0,1fr)_3rem] items-center gap-3">
                  <span className="truncate">{surfaceName(row.surface)}</span>
                  <span className="h-2 rounded-full bg-ink" style={{ width: `${Math.max(1, (row.clicks / Math.max(1, clicks)) * 100)}%` }} />
                  <span className="text-right tabular-nums">{row.clicks}</span>
                </li>
              ))}
            </ul>
          </section>
          <CommissionImport partners={data.partners} onImported={() => setVersion((value) => value + 1)} />
          <section className="grid gap-3">
            <h2 className="text-xl font-medium">Latest commissions</h2>
            {latest.length === 0 ? <p className="text-sm text-ink/70">Nothing imported yet.</p> : null}
            <ul className="divide-y divide-line text-sm">
              {latest.slice(0, 50).map((row) => (
                <li key={row.id} className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-2">
                  <span>
                    {row.partnerName} · {row.bookingRef}
                    {row.bookedOn ? ` · ${row.bookedOn}` : ""}
                  </span>
                  <span className="tabular-nums">
                    {money(row.amount, row.currency)} · {row.status}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </>
      ) : null}
    </div>
  );
}

function Money({ totals, state, last }: { totals: CommissionTotal[]; state: "pending" | "confirmed" | "cancelled"; last?: boolean }) {
  const shown = totals.filter((item) => item[state] > 0);
  return (
    <td className={`py-3 text-right ${last ? "" : "pr-4"}`}>
      {shown.length === 0 ? "0" : shown.map((item) => <span key={item.currency} className="block">{money(item[state], item.currency)}</span>)}
    </td>
  );
}

function surfaceName(surface: string) {
  if (surface.startsWith("guide:")) return `Guide: ${surface.slice(6).replaceAll("-", " ")}`;
  return surfaceNames[surface] ?? surface;
}

function money(amount: number, currency: string) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency }).format(amount);
}
