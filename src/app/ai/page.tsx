"use client";

import { useState } from "react";

import { Field, Notice, PrimaryButton, controlClass } from "@/components/fields";
import { PageHead } from "@/components/page-parts";
import { adminApi } from "@/lib/api";
import { count } from "@/lib/format";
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
    <div className="grid gap-10">
      <PageHead title="AI use">
        Planning a trip, asking for ideas and reading a booking each use AI. Limits are for one person for one day, and
        changes work at once.
      </PageHead>
      <Notice error={error} saved={saved} />
      {!data && !error ? <p className="text-sm">Loading AI use</p> : null}
      {data ? (
        <>
          <section className="grid gap-3">
            <h2 className="text-xl font-medium">Today</h2>
            <p className="text-sm">
              {count(data.today.asks, "request")} from {count(data.today.people, "member")} and {count(data.today.guests, "guest")}, and{" "}
              {count(data.today.guides, "place guide")} written.
            </p>
            {data.today.top.length > 0 ? (
              <ul className="grid max-w-md gap-1 text-sm">
                {data.today.top.map((row) => (
                  <li key={row.username} className="flex justify-between gap-4 border-b border-line py-1.5">
                    <span>@{row.username}</span>
                    <span className="tabular-nums">{row.asks}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
          <section className="grid gap-3">
            <h2 className="text-xl font-medium">{data.limits.paused ? "AI is paused" : "Pause AI"}</h2>
            <p className="max-w-lg text-sm leading-6 text-ink/75">
              Use this if costs jump or answers go wrong. Trips can still be planned with our own suggestions.
            </p>
            <div>
              <PrimaryButton
                type="button"
                disabled={pending}
                onClick={() =>
                  void run(() => adminApi.saveAi({ ...data.limits, paused: !data.limits.paused }), data.limits.paused ? "AI is back on" : "AI is paused")
                }
              >
                {data.limits.paused ? "Turn AI back on" : "Pause AI for everyone"}
              </PrimaryButton>
            </div>
          </section>
          <Limits limits={data.limits} pending={pending} onSave={(limits) => void run(() => adminApi.saveAi(limits), "Saved limits")} />
        </>
      ) : null}
    </div>
  );
}

function Limits({ limits, pending, onSave }: { limits: AiLimits; pending: boolean; onSave: (limits: AiLimits) => void }) {
  const [typed, setTyped] = useState<Partial<Record<(typeof fields)[number]["key"], string>>>({});
  return (
    <form
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        onSave({ ...limits, ...Object.fromEntries(Object.entries(typed).map(([key, value]) => [key, Number(value)])) });
      }}
    >
      <h2 className="text-xl font-medium">Limits a day</h2>
      <div className="grid max-w-lg gap-4 sm:grid-cols-2">
        {fields.map((field) => (
          <Field key={field.key} label={field.label}>
            <input
              type="number"
              min={1}
              max={1000}
              className={controlClass}
              value={typed[field.key] ?? limits[field.key]}
              onChange={(event) => setTyped({ ...typed, [field.key]: event.target.value })}
              required
            />
          </Field>
        ))}
      </div>
      <div>
        <PrimaryButton type="submit" disabled={pending}>
          Save limits
        </PrimaryButton>
      </div>
    </form>
  );
}
