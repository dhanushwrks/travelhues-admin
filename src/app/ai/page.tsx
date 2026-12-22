"use client";

import { useState } from "react";

import { Field, Notice, PrimaryButton, controlClass } from "@/components/fields";
import { BarList, Card, Loading, PageHead, Switch } from "@/components/page-parts";
import { adminApi } from "@/lib/api";
import type { AiLimits } from "@/lib/types";
import { useDesk } from "@/lib/use-desk";

const fields = [
  { key: "memberAsks", label: "Requests, signed in" },
  { key: "guestAsks", label: "Requests, guests" },
  { key: "memberGuides", label: "Place guides, signed in" },
  { key: "guestGuides", label: "Place guides, guests" },
] as const;

export default function AiPage() {
  const { data, error, saved, pending, run } = useDesk(adminApi.ai);

  return (
    <div className="grid gap-5">
      <PageHead title="AI use">Planning a trip, asking for ideas and reading a booking each use AI.</PageHead>
      <Notice error={error} saved={saved} />
      {!data && !error ? <Loading /> : null}
      {data ? (
        <>
          <Card>
            <Switch
              label={data.limits.paused ? "AI is paused for everyone" : "AI is on"}
              hint="Turn it off if costs jump or answers go wrong. Trips can still be planned with our own suggestions."
              checked={!data.limits.paused}
              disabled={pending}
              onChange={(on) => void run(() => adminApi.saveAi({ ...data.limits, paused: !on }), on ? "AI is back on" : "AI is paused")}
            />
          </Card>
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <Card title="Today">
              <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
                {(
                  [
                    ["Requests", data.today.asks],
                    ["Members", data.today.people],
                    ["Guests", data.today.guests],
                    ["Place guides", data.today.guides],
                  ] as const
                ).map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-[13px] text-muted">{label}</dt>
                    <dd className="text-xl font-semibold tracking-tight">{value.toLocaleString("en-IN")}</dd>
                  </div>
                ))}
              </dl>
              {data.today.top.length > 0 ? (
                <div className="mt-6 grid gap-3">
                  <h3 className="text-[13px] font-medium">Most requests</h3>
                  <BarList rows={data.today.top.map((row) => ({ name: `@${row.username}`, count: row.asks }))} />
                </div>
              ) : null}
            </Card>
            <Limits limits={data.limits} pending={pending} onSave={(limits) => run(() => adminApi.saveAi(limits), "Saved limits")} />
          </div>
        </>
      ) : null}
    </div>
  );
}

function Limits({ limits, pending, onSave }: { limits: AiLimits; pending: boolean; onSave: (limits: AiLimits) => Promise<boolean> }) {
  const [typed, setTyped] = useState<Partial<Record<(typeof fields)[number]["key"], string>>>({});
  return (
    <Card title="Limits for one person a day" description="Changes work at once.">
      <form
        className="grid gap-4"
        onSubmit={async (event) => {
          event.preventDefault();
          if (await onSave({ ...limits, ...Object.fromEntries(Object.entries(typed).map(([key, value]) => [key, Number(value)])) })) setTyped({});
        }}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map((field) => (
            <Field key={field.key} label={field.label}>
              <input type="number" min={1} max={1000} className={controlClass} value={typed[field.key] ?? limits[field.key]} onChange={(event) => setTyped({ ...typed, [field.key]: event.target.value })} required />
            </Field>
          ))}
        </div>
        <div className="flex justify-end">
          <PrimaryButton type="submit" disabled={pending || Object.keys(typed).length === 0}>
            Save limits
          </PrimaryButton>
        </div>
      </form>
    </Card>
  );
}
