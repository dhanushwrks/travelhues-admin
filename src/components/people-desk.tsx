"use client";

import { useEffect, useState } from "react";

import { Notice, QuietButton, controlClass } from "@/components/fields";
import { OffWithReason, PageHead, Tabs } from "@/components/page-parts";
import { adminApi } from "@/lib/api";
import { count, day, problem } from "@/lib/format";
import type { DeskPerson } from "@/lib/types";

type View = "all" | "travellers" | "creators" | "suspended";

const views: { id: View; label: string }[] = [
  { id: "all", label: "Everyone" },
  { id: "travellers", label: "Travellers" },
  { id: "creators", label: "Creators" },
  { id: "suspended", label: "Suspended" },
];

export function PeopleDesk({ start }: { start: View }) {
  const [view, setView] = useState<View>(start);
  const [typed, setTyped] = useState("");
  const [found, setFound] = useState<{ total: number; people: DeskPerson[] } | null>(null);
  const [bands, setBands] = useState<string[]>([]);
  const [version, setVersion] = useState(0);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let active = true;
    const wait = setTimeout(() => {
      Promise.all([adminApi.people(typed, view), adminApi.priceBands()])
        .then(([people, rows]) => {
          if (!active) return;
          setFound(people);
          setBands([...new Set(rows.map((row) => row.followerBand))]);
        })
        .catch((caught: unknown) => {
          if (active) setError(problem(caught, "Could not load accounts"));
        });
    }, 250);
    return () => {
      active = false;
      clearTimeout(wait);
    };
  }, [typed, view, version]);

  async function run(change: () => Promise<void>, message: string) {
    setPending(true);
    setError("");
    setSaved("");
    try {
      await change();
      setSaved(message);
      setVersion((value) => value + 1);
      return true;
    } catch (caught) {
      setError(problem(caught, "Could not save"));
      return false;
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="grid gap-8">
      <PageHead title="Accounts">
        Travellers and creators. You see how many trips they have, never what is in them: trip details, tickets and passport
        dates stay private.
      </PageHead>
      <input
        type="search"
        aria-label="Search accounts"
        placeholder="Name, username or email"
        className={`${controlClass} max-w-md`}
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
      />
      <Tabs tabs={views} value={view} onChange={setView} />
      <Notice error={error} saved={saved} />
      {found === null && !error ? <p className="text-sm">Loading accounts</p> : null}
      {found?.total === 0 ? <p className="text-sm text-ink/70">Nobody here.</p> : null}
      {found && found.total > 0 ? (
        <>
          <ul className="divide-y divide-line border-y border-line">
            {found.people.map((row) => (
              <li key={row.id} className="grid gap-2 py-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-lg">{row.name}</h2>
                  <span className={`text-sm ${row.suspended ? "text-red" : "text-ink/70"}`}>
                    {row.suspended ? "Suspended" : row.switchedOff ? "Switched off by them" : row.creator ? "Creator" : "Traveller"}
                  </span>
                </div>
                <p className="text-sm text-ink/70">
                  @{row.username}, {row.email}, {row.creator ? `${count(row.trips, "trip")} made, ` : ""}
                  {count(row.plans, "trip")} planned
                </p>
                {row.suspended ? (
                  <p className="text-sm">
                    {row.suspended.reason} ({day(row.suspended.at)})
                  </p>
                ) : null}
                <div className={`flex flex-wrap items-center gap-x-4 gap-y-2 ${row.creator ? "" : "-ml-3"}`}>
                  {row.followerBand !== null ? (
                    <label className="flex items-center gap-2 text-sm">
                      Follower band
                      <select
                        className="rounded-md border border-line bg-paper px-2 py-1.5"
                        value={row.followerBand}
                        disabled={pending}
                        onChange={(event) =>
                          void run(() => adminApi.setFollowerBand(row.id, event.target.value), `Changed the band for @${row.username}`)
                        }
                      >
                        {[...new Set([row.followerBand, ...bands])].map((band) => (
                          <option key={band}>{band}</option>
                        ))}
                      </select>
                    </label>
                  ) : null}
                  {row.suspended ? (
                    <QuietButton
                      type="button"
                      disabled={pending}
                      onClick={() => void run(() => adminApi.restore(row.id), `Restored @${row.username}`)}
                    >
                      Restore
                    </QuietButton>
                  ) : (
                    <OffWithReason
                      label="Suspend"
                      effect={`@${row.username} will be signed out and cannot sign in${row.creator ? ", and their trips will be hidden" : ""}. Nothing is deleted.`}
                      pending={pending}
                      onConfirm={(reason) => run(() => adminApi.suspend(row.id, reason), `Suspended @${row.username}`)}
                    />
                  )}
                </div>
              </li>
            ))}
          </ul>
          {found.total > found.people.length ? (
            <p className="text-sm text-ink/70">
              Showing {found.people.length} of {found.total}. Search to find the others.
            </p>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
