"use client";

import { useEffect, useState } from "react";

import { CommissionImport } from "@/components/commission-import";
import { Notice } from "@/components/fields";
import { Badge, BarList, Card, Empty, Loading, PageHead } from "@/components/page-parts";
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
  const connected = data?.partners.filter((row) => row.connected).length ?? 0;

  return (
    <div className="grid gap-5">
      <PageHead
        title="Partners"
        actions={
          <select aria-label="Time shown" className="min-h-10 rounded-lg border border-line bg-paper px-3 text-[13px]" value={days} onChange={(event) => setDays(Number(event.target.value))}>
            {spans.map((span) => (
              <option key={span} value={span}>
                Last {span} days
              </option>
            ))}
          </select>
        }
      >
        Taps on booking links in the app and on the website, and what partners paid for them.
      </PageHead>
      <Notice error={error} saved="" />
      {!data && !error ? <Loading /> : null}
      {data ? (
        <>
          <Card
            flush
            title="By partner"
            description={`${clicks.toLocaleString("en-IN")} clicks in the last ${data.days} days. ${connected} of ${data.partners.length} partners earn. Commissions are everything imported so far.`}
          >
            <div className="relative overflow-x-auto border-t border-line">
              <table className="w-full min-w-[720px] text-left tabular-nums">
                <thead className="text-xs text-muted">
                  <tr>
                    {["Partner", "Clicks", "Bookings", "Pending", "Confirmed", "Cancelled"].map((label, i) => (
                      <th key={label} className={`py-2.5 font-medium ${i === 0 ? "px-5" : "px-3 text-right last:pr-5"}`}>
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.partners.map((row) => (
                    <tr key={row.key} className="border-t border-line hover:bg-canvas">
                      <th scope="row" className="px-5 py-3 font-normal">
                        <span className="flex items-center gap-2 font-medium">
                          {row.name}
                          {row.connected ? <Badge tone="good">Earning</Badge> : <Badge>Not connected</Badge>}
                        </span>
                        {row.connected ? null : <span className="block text-xs break-words text-muted">Needs {row.settings.join(" or ")} on the server</span>}
                      </th>
                      <td className="px-3 py-3 text-right">{row.clicks}</td>
                      <td className="px-3 py-3 text-right">{row.commissions.reduce((sum, item) => sum + item.bookings, 0)}</td>
                      <Money totals={row.commissions} state="pending" />
                      <Money totals={row.commissions} state="confirmed" />
                      <Money totals={row.commissions} state="cancelled" />
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <Card title="Clicks by screen">
              {data.surfaces.length === 0 ? <p className="text-muted">No clicks in this time.</p> : <BarList rows={data.surfaces.map((row) => ({ name: surfaceName(row.surface), count: row.clicks }))} />}
            </Card>
            <Card title="Latest commissions" flush>
              {latest.length === 0 ? (
                <Empty icon="link" title="Nothing imported yet">
                  Import a report below to see commissions here.
                </Empty>
              ) : (
                <ul className="max-h-96 divide-y divide-line overflow-y-auto border-t border-line">
                  {latest.slice(0, 50).map((row) => (
                    <li key={row.id} className="flex items-center justify-between gap-4 px-5 py-2.5">
                      <span className="grid min-w-0">
                        <span className="truncate font-medium">{row.partnerName}</span>
                        <span className="truncate text-xs text-muted">
                          {row.bookingRef}
                          {row.bookedOn ? `, ${row.bookedOn}` : ""}
                        </span>
                      </span>
                      <span className="grid justify-items-end gap-0.5">
                        <span className="font-medium tabular-nums">{money(row.amount, row.currency)}</span>
                        <Badge tone={row.status === "confirmed" ? "good" : row.status === "pending" ? "warn" : "danger"}>{row.status}</Badge>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
          <CommissionImport partners={data.partners} onImported={() => setVersion((value) => value + 1)} />
        </>
      ) : null}
    </div>
  );
}

function Money({ totals, state }: { totals: CommissionTotal[]; state: "pending" | "confirmed" | "cancelled" }) {
  const shown = totals.filter((item) => item[state] > 0);
  return (
    <td className="px-3 py-3 text-right last:pr-5">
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
