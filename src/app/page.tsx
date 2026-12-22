"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { adminApi, apiBase } from "@/lib/api";
import { count, rupees } from "@/lib/format";
import type { DeskOverview, Settings, Story, WaitlistRequest } from "@/lib/types";

type DeskState = {
  settings: Settings;
  requests: WaitlistRequest[];
  stories: Story[];
  countries: { code: string; name: string }[];
  overview: DeskOverview;
};

export default function DeskHome() {
  const [desk, setDesk] = useState<DeskState | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      adminApi.settings(),
      adminApi.waitlist(),
      adminApi.stories(),
      fetch(`${apiBase}/countries`).then(
        (response) => {
          if (!response.ok) throw new Error("Could not load countries");
          return response.json() as Promise<{ code: string; name: string }[]>;
        },
      ),
      adminApi.overview(),
    ])
      .then(([settings, requests, stories, countries, overview]) => {
        if (active) setDesk({ settings, requests, stories, countries, overview });
      })
      .catch((caught: unknown) => {
        if (active) setError(caught instanceof Error ? caught.message : "Could not load the desk");
      });
    return () => {
      active = false;
    };
  }, []);

  const names = new Map(desk?.countries.map((country) => [country.code, country.name]));
  const open = desk?.settings.app.enabledCountries.map((code) => names.get(code) ?? code) ?? [];
  const waiting = desk?.requests.filter((request) => request.status === "pending") ?? [];

  return (
    <div className="grid gap-8">
      <div className="grid gap-2">
        <h1 className="text-3xl font-medium tracking-tight">Desk</h1>
        <p className="max-w-md text-sm leading-6 text-ink/75">
          What is happening in the app, and what needs you.
        </p>
      </div>
      {error ? <p className="text-sm text-red">{error}</p> : null}
      {desk === null && !error ? <p className="text-sm">Loading the desk</p> : null}
      {desk ? <Numbers overview={desk.overview} /> : null}
      {desk ? <NeedsYou overview={desk.overview} waiting={waiting.length} /> : null}
      {desk ? (
        <ul className="divide-y divide-line border-y border-line">
          <LedgerLink href="/countries" label="Countries">
            <span className="text-lg">{open.length > 0 ? open.join(", ") : "None open"}</span>
            <span className="text-sm text-ink/70">
              {open.length === 0
                ? "Creators cannot publish until a country is open"
                : "Open for stories and shorts"}
            </span>
          </LedgerLink>
          <LedgerLink href="/waitlist" label="Waitlist">
            <span className="text-lg">
              {waiting.length === 0
                ? "No one is waiting"
                : waiting.length === 1
                  ? waiting[0].name
                  : `${waiting.length} people waiting`}
            </span>
            <span className="text-sm text-ink/70">
              {waiting.length > 1
                ? waiting.map((request) => request.name).join(", ")
                : waiting.length === 0
                  ? "New requests show up here"
                  : "Accept a request, then send an invite"}
            </span>
          </LedgerLink>
          <LedgerLink href="/settings" label="Settings">
            <span className="text-lg">{desk.settings.app.name}</span>
            <span className="text-sm text-ink/70">
              {desk.settings.api.contentPublished ? "Stories are public" : "Stories are hidden"}
              {". "}
              {desk.settings.app.mapsEnabled ? "Maps are on" : "Maps are off"}
            </span>
          </LedgerLink>
          <LedgerLink href="/stories" label="Stories">
            <span className="text-lg">
              {desk.stories.length === 0
                ? "No stories yet"
                : desk.stories.length === 1
                  ? desk.stories[0].title
                  : `${desk.stories.length} stories`}
            </span>
            <span className="text-sm text-ink/70">Spots and the days built from them</span>
          </LedgerLink>
        </ul>
      ) : null}
    </div>
  );
}

function Numbers({ overview }: { overview: DeskOverview }) {
  const { plans, topPlaces, ai } = overview;
  return (
    <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2 md:grid-cols-4">
      <Figure label="Trips planned this week" value={plans.week} note={`${plans.month} in 30 days, ${plans.shared} shared in all`} />
      <Figure label="Travellers" value={overview.travellers} note={topPlaces.length ? `Going to ${topPlaces.slice(0, 3).map((row) => row.name).join(", ")}` : "No trips in 30 days"} />
      <Figure label="Creators" value={overview.creators} note={`${count(overview.creatorTrips, "trip")} live`} />
      <Figure label="AI requests today" value={ai.asks} note={ai.paused ? "AI is paused" : `From ${count(ai.people, "member")} and guests`} />
    </dl>
  );
}

function Figure({ label, value, note }: { label: string; value: number; note: string }) {
  return (
    <div className="grid content-start gap-0.5">
      <dt className="text-sm text-ink/70">{label}</dt>
      <dd className="text-3xl font-medium tracking-tight">{value.toLocaleString("en-IN")}</dd>
      <dd className="text-sm text-ink/70">{note}</dd>
    </div>
  );
}

function NeedsYou({ overview, waiting }: { overview: DeskOverview; waiting: number }) {
  const due = overview.rulesDue;
  const lines = [
    waiting > 0 ? { href: "/waitlist", text: `${count(waiting, "person", "people")} waiting to join as a creator` } : null,
    overview.owed > 0 ? { href: "/money", text: `${rupees(overview.owed)} to pay creators for finished orders` } : null,
    due.length > 0 ? { href: "/travel-info", text: `Visa rules to check: ${due.slice(0, 4).join(", ")}${due.length > 4 ? ` and ${due.length - 4} more` : ""}` } : null,
    overview.ai.paused ? { href: "/ai", text: "AI is paused for everyone" } : null,
    overview.suspended > 0 ? { href: "/people?show=suspended", text: `${count(overview.suspended, "account")} suspended` } : null,
    overview.takenDown > 0 ? { href: "/creator-content", text: `${count(overview.takenDown, "item")} of creator content taken down` } : null,
  ].filter((line) => line !== null);
  return (
    <section className="grid gap-3">
      <h2 className="text-xl font-medium">Needs you</h2>
      {lines.length === 0 ? <p className="text-sm text-ink/70">Nothing right now.</p> : null}
      <ul className="grid gap-2 text-sm">
        {lines.map((line) => (
          <li key={line.href}>
            <Link href={line.href} className="underline underline-offset-4">
              {line.text}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function LedgerLink({
  href,
  label,
  children,
}: {
  href: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <li>
      <Link
        href={href}
        className="grid gap-1 py-5 md:grid-cols-[9rem_minmax(0,1fr)] md:items-baseline md:gap-6"
      >
        <span className="text-sm text-ink/70">{label}</span>
        <span className="grid gap-1">{children}</span>
      </Link>
    </li>
  );
}
