"use client";

import { useState } from "react";

import { Field, Notice, PrimaryButton, QuietButton, controlClass } from "@/components/fields";
import { PageHead } from "@/components/page-parts";
import { adminApi } from "@/lib/api";
import { count, day, rupees } from "@/lib/format";
import type { PriceBand } from "@/lib/types";
import { useDesk } from "@/lib/use-desk";

const services: Record<string, string> = { dm: "Priority DM", call: "Call", custom_plan: "Custom plan", plan_review: "Plan review" };

const load = async () => {
  const [commerce, bands, payouts] = await Promise.all([adminApi.commerce(), adminApi.priceBands(), adminApi.payouts()]);
  return { commerce, bands, payouts };
};

export default function MoneyPage() {
  const { data, error, saved, pending, run } = useDesk(load);
  const [fee, setFee] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const owed = data?.payouts.due.reduce((sum, row) => sum + row.amount, 0) ?? 0;

  return (
    <div className="grid gap-10">
      <PageHead title="Fees and payouts">What Travelhues keeps from creator services, the prices we suggest, and what creators are owed.</PageHead>
      <Notice error={error} saved={saved} />
      {!data && !error ? <p className="text-sm">Loading</p> : null}
      {data ? (
        <>
          <form
            className="grid gap-3"
            onSubmit={async (event) => {
              event.preventDefault();
              const bps = Math.round(Number(fee ?? data.commerce.platformFeePercent) * 100);
              if (await run(async () => ({ ...data, commerce: await adminApi.saveFee(bps) }), "Saved the fee")) setFee(null);
            }}
          >
            <h2 className="text-xl font-medium">Travelhues fee</h2>
            <p className="max-w-lg text-sm leading-6 text-ink/75">
              For new orders. Orders already placed keep their fee.{" "}
              {!data.commerce.paymentsOpen
                ? "Payments are closed."
                : data.commerce.paymentProvider === "mock"
                  ? "Payments are in test mode: no real money moves."
                  : "Payments are open."}
            </p>
            <div className="flex items-end gap-3">
              <Field label="Percent">
                <input
                  type="number"
                  min={0}
                  max={50}
                  step={0.01}
                  className={controlClass}
                  value={fee ?? data.commerce.platformFeePercent}
                  onChange={(event) => setFee(event.target.value)}
                  required
                />
              </Field>
              <PrimaryButton type="submit" disabled={pending}>
                Save fee
              </PrimaryButton>
            </div>
          </form>
          <section className="grid gap-3">
            <h2 className="text-xl font-medium">Owed to creators</h2>
            {data.payouts.due.length === 0 ? <p className="text-sm text-ink/70">Nothing is owed right now.</p> : null}
            <ul className="grid max-w-lg gap-1 text-sm">
              {data.payouts.due.map((row) => (
                <li key={row.username} className="flex justify-between gap-4 border-b border-line py-1.5">
                  <span>
                    @{row.username}, {count(row.orders, "order")}
                  </span>
                  <span className="tabular-nums">{rupees(row.amount)}</span>
                </li>
              ))}
            </ul>
            {owed > 0 && !asking ? (
              <div>
                <PrimaryButton type="button" onClick={() => setAsking(true)}>
                  Record payouts
                </PrimaryButton>
              </div>
            ) : null}
            {owed > 0 && asking ? (
              <div className="grid max-w-lg gap-3">
                <p className="text-sm leading-6">
                  This marks {rupees(owed)} as settled and cannot be undone here. It does not send any money: pay creators from
                  your bank.
                </p>
                <div className="flex gap-2">
                  <PrimaryButton
                    type="button"
                    disabled={pending}
                    onClick={async () => {
                      await run(async () => {
                        await adminApi.runPayouts();
                        return { ...data, payouts: await adminApi.payouts() };
                      }, "Recorded payouts");
                      setAsking(false);
                    }}
                  >
                    Record {rupees(owed)}
                  </PrimaryButton>
                  <QuietButton type="button" onClick={() => setAsking(false)}>
                    Cancel
                  </QuietButton>
                </div>
              </div>
            ) : null}
            {data.payouts.recorded.length > 0 ? (
              <details className="text-sm">
                <summary className="cursor-pointer">Recorded before ({data.payouts.recorded.length})</summary>
                <ul className="mt-2 grid max-w-lg gap-1">
                  {data.payouts.recorded.map((row) => (
                    <li key={row.id} className="flex justify-between gap-4 border-b border-line py-1.5">
                      <span>
                        @{row.username}, {day(row.createdAt)}
                      </span>
                      <span className="tabular-nums">{rupees(row.amount)}</span>
                    </li>
                  ))}
                </ul>
              </details>
            ) : null}
          </section>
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
  const add = () => {
    const band = name.trim();
    if (!band || names.includes(band)) return;
    setRows([...rows, ...rows.filter((row) => row.followerBand === "default").map((row) => ({ ...row, followerBand: band }))]);
    setName("");
  };

  return (
    <section className="grid gap-4">
      <div className="grid gap-1">
        <h2 className="text-xl font-medium">Suggested prices</h2>
        <p className="max-w-lg text-sm leading-6 text-ink/75">
          The range a creator sees when they set a price. Give a creator their follower band on the Accounts page; the others get
          the default.
        </p>
      </div>
      {names.map((band) => (
        <fieldset key={band} className="grid gap-2">
          <legend className="flex w-full items-center justify-between pb-1 text-base">
            {band === "default" ? "Default" : band}
            {band === "default" ? null : (
              <QuietButton type="button" onClick={() => setRows(rows.filter((row) => row.followerBand !== band))}>
                Remove
              </QuietButton>
            )}
          </legend>
          {rows.map((row) =>
            row.followerBand === band ? (
              <div key={row.kind} className="grid max-w-lg grid-cols-[minmax(0,1fr)_6.5rem_6.5rem] items-center gap-3 text-sm">
                <span>{services[row.kind] ?? row.kind}</span>
                {(["lowInr", "highInr"] as const).map((key) => (
                  <input
                    key={key}
                    type="number"
                    min={1}
                    aria-label={`${services[row.kind] ?? row.kind}, ${key === "lowInr" ? "lowest" : "highest"} price in rupees`}
                    className={controlClass}
                    value={row[key] || ""}
                    onChange={(event) => edit(row, { [key]: Number(event.target.value) })}
                  />
                ))}
              </div>
            ) : null,
          )}
        </fieldset>
      ))}
      <div className="flex max-w-lg items-end gap-2">
        <Field label="New follower band, such as 10k to 50k">
          <input className={controlClass} value={name} maxLength={40} onChange={(event) => setName(event.target.value)} />
        </Field>
        <QuietButton type="button" onClick={add} disabled={!name.trim()}>
          Add
        </QuietButton>
      </div>
      {wrong ? <p className="text-sm text-red">The highest price has to be at least the lowest.</p> : null}
      <div>
        <PrimaryButton type="button" disabled={pending || wrong || rows === bands} onClick={() => onSave(rows)}>
          Save suggested prices
        </PrimaryButton>
      </div>
    </section>
  );
}
