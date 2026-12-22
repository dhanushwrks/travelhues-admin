"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { Notice, PrimaryButton } from "@/components/fields";
import { adminApi } from "@/lib/api";
import type { CreatorReferral } from "@/lib/types";

const views = [
  { id: "open", label: "To contact", stages: ["sent"] },
  { id: "moving", label: "In progress", stages: ["contacted", "applied"] },
  { id: "done", label: "Joined", stages: ["joined"] },
  { id: "closed", label: "Closed", stages: ["closed"] },
] as const;

const stageNames: Record<CreatorReferral["stage"], string> = {
  sent: "New",
  contacted: "Contacted",
  applied: "Applied, see the waitlist",
  joined: "Joined",
  closed: "Closed",
};

export default function ReferralsPage() {
  const [rows, setRows] = useState<CreatorReferral[] | null>(null);
  const [view, setView] = useState<(typeof views)[number]["id"]>("open");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");

  useEffect(() => {
    let active = true;
    adminApi
      .referrals()
      .then((next) => {
        if (active) setRows(next);
      })
      .catch((caught: unknown) => {
        if (active) setError(caught instanceof Error ? caught.message : "Could not load referrals");
      });
    return () => {
      active = false;
    };
  }, []);

  async function mark(row: CreatorReferral, status: CreatorReferral["status"], message: string) {
    setError("");
    setSaved("");
    try {
      setRows(await adminApi.setReferralStatus(row.id, status));
      setSaved(message);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not update");
    }
  }

  const inView = (id: string) => {
    const stages: readonly string[] = views.find((item) => item.id === id)?.stages ?? [];
    return rows?.filter((row) => stages.includes(row.stage)) ?? [];
  };
  const visible = inView(view);

  return (
    <div className="grid gap-10">
      <div className="grid gap-1">
        <h1 className="text-3xl font-medium tracking-tight">Referrals</h1>
        <p className="max-w-lg text-sm leading-6 text-ink/75">
          Creators that travellers want on Travelhues. Write to them, then send an invite link from the{" "}
          <Link href="/waitlist" className="underline">
            waitlist
          </Link>
          . Applying and joining show up here by themselves when the profile link is the same.
        </p>
      </div>
      <Notice error={error} saved={saved} />
      <div className="flex flex-wrap gap-5 text-sm">
        {views.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={view === item.id}
            className={view === item.id ? "text-ink" : "text-ink/50"}
            onClick={() => setView(item.id)}
          >
            {item.label}
            {rows ? ` ${inView(item.id).length}` : ""}
          </button>
        ))}
      </div>
      {rows === null ? (
        error ? null : <p className="text-sm">Loading referrals</p>
      ) : visible.length === 0 ? (
        <p className="text-sm text-ink/70">Nobody here.</p>
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {visible.map((row) => (
            <li key={row.id} className="grid gap-3 py-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-lg">{row.name}</h2>
                <span className="text-sm text-ink/70">{stageNames[row.stage]}</span>
              </div>
              <a href={row.url} className="text-sm underline" target="_blank" rel="noreferrer nofollow">
                {row.url.replace(/^https:\/\/(www\.)?/, "")}
              </a>
              {row.note ? <p className="max-w-lg text-sm leading-6">{row.note}</p> : null}
              <p className="text-sm text-ink/70">
                {row.by ? `From @${row.by}` : "From a deleted account"} on {day(row.createdAt)}
                {row.times > 1 ? `, named by ${row.times} travellers` : ""}
              </p>
              {row.stage === "sent" || row.stage === "contacted" || row.stage === "closed" ? (
                <div className="flex items-center gap-4">
                  {row.stage === "sent" ? (
                    <PrimaryButton type="button" onClick={() => void mark(row, "contacted", "Marked as contacted")}>
                      I contacted them
                    </PrimaryButton>
                  ) : null}
                  <button
                    type="button"
                    className="text-sm text-ink/70"
                    onClick={() =>
                      void (row.stage === "closed"
                        ? mark(row, "new", "Opened again")
                        : mark(row, "declined", "Closed"))
                    }
                  >
                    {row.stage === "closed" ? "Open again" : "Close"}
                  </button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function day(value: string) {
  return new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}
