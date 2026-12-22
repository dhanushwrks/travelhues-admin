"use client";

import { useState } from "react";

import { BareButton, Field, Notice, PrimaryButton, QuietButton, controlClass } from "@/components/fields";
import { Icon } from "@/components/icon";
import { Avatar, Badge, Card, ConfirmButton, Empty, Loading, PageHead } from "@/components/page-parts";
import { adminApi } from "@/lib/api";
import { count, day, rupees } from "@/lib/format";
import type { PriceBand } from "@/lib/types";
import { useDesk } from "@/lib/use-desk";

const services: Record<string, string> = { dm: "Priority DM", call: "Call", plan_review: "Plan review", custom_plan: "Custom plan" };

const load = async () => {
  const [commerce, bands, payouts] = await Promise.all([adminApi.commerce(), adminApi.priceBands(), adminApi.payouts()]);
  return { commerce, bands, payouts };
};

export default function MoneyPage() {
  const { data, error, saved, pending, run } = useDesk(load);
  const [fee, setFee] = useState<string | null>(null);
  const owed = data?.payouts.due.reduce((sum, row) => sum + row.amount, 0) ?? 0;
  const percent = Number(fee ?? data?.commerce.platformFeePercent ?? 0);

  return (
    <div className="grid gap-5">
      <PageHead title="Fees and payouts">What Travelhues keeps from creator services, the prices we suggest, and what creators are owed.</PageHead>
      <Notice error={error} saved={saved} />
      {!data && !error ? <Loading /> : null}
      {data ? (
        <>
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <Card
              flush
              title="Owed to creators"
              description={owed > 0 ? `${rupees(owed)} for finished orders, after our fee` : undefined}
              actions={
                owed > 0 ? (
                  <ConfirmButton
                    tone="primary"
                    label="Record payouts"
                    title={`Record ${rupees(owed)} as paid?`}
                    effect="This marks the amount as settled and cannot be undone here. It does not send any money: pay creators from your bank."
                    disabled={pending}
                    onConfirm={() =>
                      run(async () => {
                        await adminApi.runPayouts();
                        return { ...data, payouts: await adminApi.payouts() };
                      }, "Recorded payouts")
                    }
                  />
                ) : null
              }
            >
              {data.payouts.due.length === 0 ? (
                <Empty icon="wallet" title="Nothing is owed">
                  Finished orders show up here.
                </Empty>
              ) : (
                <ul className="divide-y divide-line border-t border-line">
                  {data.payouts.due.map((row) => (
                    <li key={row.username} className="flex items-center gap-3 px-5 py-3">
                      <Avatar name={row.username} />
                      <span className="grid min-w-0 flex-1">
                        <span className="truncate font-medium">@{row.username}</span>
                        <span className="text-[13px] text-muted">{count(row.orders, "order")}</span>
                      </span>
                      <span className="font-semibold tabular-nums">{rupees(row.amount)}</span>
                    </li>
                  ))}
                </ul>
              )}
              {data.payouts.recorded.length > 0 ? (
                <details className="border-t border-line px-5 py-3">
                  <summary className="text-[13px] text-muted hover:text-ink">Recorded before ({data.payouts.recorded.length})</summary>
                  <ul className="mt-2 grid gap-2 text-[13px]">
                    {data.payouts.recorded.map((row) => (
                      <li key={row.id} className="flex justify-between gap-4">
                        <span>
                          @{row.username}, {day(row.createdAt)}
                        </span>
                        <span className="tabular-nums">{rupees(row.amount)}</span>
                      </li>
                    ))}
                  </ul>
                </details>
              ) : null}
            </Card>
            <Card
              title="Travelhues fee"
              actions={!data.commerce.paymentsOpen ? <Badge tone="danger">Payments closed</Badge> : data.commerce.paymentProvider === "mock" ? <Badge tone="warn">Test payments</Badge> : <Badge tone="good">Payments open</Badge>}
            >
              <form
                className="grid gap-4"
                onSubmit={async (event) => {
                  event.preventDefault();
                  if (await run(async () => ({ ...data, commerce: await adminApi.saveFee(Math.round(percent * 100)) }), "Saved the fee")) setFee(null);
                }}
              >
                <Field label="Percent of each order" hint="New orders only. Orders already placed keep their fee.">
                  <input type="number" min={0} max={50} step={0.01} className={controlClass} value={fee ?? data.commerce.platformFeePercent} onChange={(event) => setFee(event.target.value)} required />
                </Field>
                <p className="rounded-lg bg-canvas px-3 py-2 text-[13px] text-muted">
                  On a {rupees(1000)} order, we keep {rupees(percent * 10)} and the creator gets {rupees(1000 - percent * 10)}.
                </p>
                <PrimaryButton type="submit" disabled={pending || fee === null}>
                  Save fee
                </PrimaryButton>
              </form>
            </Card>
          </div>
          <Bands
            key={JSON.stringify(data.bands)}
            bands={data.bands}
            pending={pending}
            onSave={(bands) => void run(async () => ({ ...data, bands: await adminApi.savePriceBands(bands) }), "Saved suggested prices")}
          />
        </>
      ) : null}
    </div>
  );
}

function Bands({ bands, pending, onSave }: { bands: PriceBand[]; pending: boolean; onSave: (bands: PriceBand[]) => void }) {
  const [rows, setRows] = useState(bands);
  const [name, setName] = useState("");
  const names = [...new Set(rows.map((row) => row.followerBand))].sort((a, b) => Number(b === "default") - Number(a === "default"));
  const wrong = rows.some((row) => row.highInr < row.lowInr);
  const edit = (target: PriceBand, change: Partial<PriceBand>) => setRows(rows.map((row) => (row === target ? { ...row, ...change } : row)));
  const add = (event: React.FormEvent) => {
    event.preventDefault();
    const band = name.trim();
    if (!band || names.includes(band)) return;
    setRows([...rows, ...rows.filter((row) => row.followerBand === "default").map((row) => ({ ...row, followerBand: band }))]);
    setName("");
  };

  return (
    <Card
      flush
      title="Suggested prices"
      description="The range in rupees a creator sees when they set a price. Give a creator their follower band on the Accounts page; the others get the default."
      actions={
        <PrimaryButton type="button" disabled={pending || wrong || rows === bands} onClick={() => onSave(rows)}>
          Save prices
        </PrimaryButton>
      }
    >
      <div className="relative overflow-x-auto border-t border-line">
        <table className="w-full min-w-[860px] text-left">
          <thead className="text-xs text-muted">
            <tr>
              <th className="px-5 py-2.5 font-medium">Followers</th>
              {Object.values(services).map((label) => (
                <th key={label} className="px-2 py-2.5 font-medium">
                  {label}
                </th>
              ))}
              <th className="px-5">
                <span className="sr-only">Remove</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {names.map((band) => (
              <tr key={band} className="border-t border-line">
                <th scope="row" className="px-5 py-3 font-medium">
                  {band === "default" ? "Default" : band}
                </th>
                {Object.entries(services).map(([kind, label]) => {
                  const row = rows.find((item) => item.kind === kind && item.followerBand === band);
                  return (
                    <td key={kind} className="px-2 py-3">
                      {row ? (
                        <span className="flex items-center gap-1.5">
                          {(["lowInr", "highInr"] as const).map((key) => (
                            <input
                              key={key}
                              type="number"
                              min={1}
                              aria-label={`${band}, ${label}, ${key === "lowInr" ? "lowest" : "highest"} price`}
                              aria-invalid={row.highInr < row.lowInr}
                              className="min-h-10 w-20 rounded-lg border border-line bg-paper px-2 tabular-nums aria-invalid:border-danger"
                              value={row[key] || ""}
                              onChange={(event) => edit(row, { [key]: Number(event.target.value) })}
                            />
                          ))}
                        </span>
                      ) : (
                        <span className="text-muted">Uses the default</span>
                      )}
                    </td>
                  );
                })}
                <td className="px-3 text-right">
                  {band === "default" ? null : (
                    <BareButton type="button" aria-label={`Remove ${band}`} onClick={() => setRows(rows.filter((row) => row.followerBand !== band))}>
                      <Icon name="trash" />
                    </BareButton>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {wrong ? <p className="px-5 pb-1 text-[13px] text-danger">The highest price has to be at least the lowest.</p> : null}
      <form className="flex items-end gap-2 border-t border-line px-5 py-4" onSubmit={add}>
        <div className="w-full max-w-xs">
          <Field label="Add a follower band">
            <input className={controlClass} placeholder="10k to 50k" value={name} maxLength={40} onChange={(event) => setName(event.target.value)} />
          </Field>
        </div>
        <QuietButton type="submit" disabled={!name.trim()}>
          Add
        </QuietButton>
      </form>
    </Card>
  );
}
