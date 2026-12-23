"use client";

import { useEffect, useState } from "react";

import { Notice, QuietButton } from "@/components/fields";
import { Avatar, Badge, Card, Empty, Loading, OffWithReason, PageHead, SearchBox, Tabs, Toolbar } from "@/components/page-parts";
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
    <div className="grid gap-5">
      <PageHead title="Accounts">
        Travellers and creators. You see how many trips they have, never what is in them: details, tickets and passport dates stay
        private.
      </PageHead>
      <Toolbar>
        <Tabs tabs={views} value={view} onChange={setView} />
        <SearchBox label="Name, username or email" value={typed} onChange={setTyped} />
      </Toolbar>
      <Notice error={error} saved={saved} />
      {found === null && !error ? <Loading /> : null}
      {found ? (
        <Card flush>
          {found.total === 0 ? (
            <Empty icon="people" title={typed ? "No one matches" : "Nobody here"}>
              {typed ? "Try part of a name, a username or an email." : undefined}
            </Empty>
          ) : (
            <ul className="divide-y divide-line">
              {found.people.map((row) => (
                <li key={row.id} className="grid items-center gap-x-6 gap-y-3 px-5 py-3.5 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_240px]">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar name={row.name} />
                    <div className="grid min-w-0">
                      <span className="flex items-center gap-2">
                        <span className="truncate font-medium">{row.name}</span>
                        {row.suspended ? <Badge tone="danger">Suspended</Badge> : row.switchedOff ? <Badge>Switched off</Badge> : row.creator ? <Badge tone="good">Creator</Badge> : null}
                      </span>
                      <span className="truncate text-[13px] text-muted">
                        @{row.username}, {row.email}
                      </span>
                    </div>
                  </div>
                  <div className="grid text-[13px] text-muted">
                    <span>
                      {count(row.plans, "trip")} planned{row.creator ? `, ${row.trips} published or drafted` : ""}
                    </span>
                    {row.suspended ? (
                      <span className="text-danger">
                        {row.suspended.reason}, {day(row.suspended.at)}
                      </span>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 md:justify-end">
                    {row.followerBand !== null ? (
                      <select
                        aria-label={`Follower band for ${row.name}`}
                        className="min-h-10 rounded-lg border border-line bg-paper px-2 text-[13px]"
                        value={row.followerBand}
                        disabled={pending}
                        onChange={(event) => void run(() => adminApi.setFollowerBand(row.id, event.target.value), `Changed the band for @${row.username}`)}
                      >
                        {[...new Set([row.followerBand, ...bands])].map((band) => (
                          <option key={band} value={band}>
                            {band === "default" ? "Default band" : band}
                          </option>
                        ))}
                      </select>
                    ) : null}
                    {row.suspended ? (
                      <QuietButton type="button" disabled={pending} onClick={() => void run(() => adminApi.restore(row.id), `Restored @${row.username}`)}>
                        Restore
                      </QuietButton>
                    ) : (
                      <OffWithReason
                        label="Suspend"
                        title={`Suspend ${row.name}?`}
                        effect={`They will be signed out and cannot sign in${row.creator ? ", and their trips will be hidden" : ""}. Nothing is deleted, and you can restore them.`}
                        pending={pending}
                        onConfirm={(reason) => run(() => adminApi.suspend(row.id, reason), `Suspended @${row.username}`)}
                      />
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      ) : null}
      {found && found.total > found.people.length ? (
        <p className="text-[13px] text-muted">
          Showing {found.people.length} of {found.total}. Search to find the others.
        </p>
      ) : null}
    </div>
  );
}
