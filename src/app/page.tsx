"use client";

import Link from "next/link";

import { Notice } from "@/components/fields";
import { Icon, type IconName } from "@/components/icon";
import { BarList, Card, Empty, Loading, PageHead } from "@/components/page-parts";
import { TripsChart } from "@/components/trips-chart";
import { adminApi } from "@/lib/api";
import { ago, count, rupees } from "@/lib/format";
import type { DeskOverview } from "@/lib/types";
import { useDesk } from "@/lib/use-desk";

const load = async () => {
  const [overview, settings, history] = await Promise.all([adminApi.overview(), adminApi.settings(), adminApi.history()]);
  return { overview, settings, history };
};

export default function OverviewPage() {
  const { data, error } = useDesk(load);
  const overview = data?.overview;

  return (
    <div className="grid gap-6">
      <PageHead title="Overview">What is happening on Travelhues, and what needs you.</PageHead>
      <Notice error={error} saved="" />
      {!data && !error ? <Loading rows={6} /> : null}
      {data && overview ? (
        <>
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Stat href="#trips" icon="route" label="Trips this week" value={overview.plans.week} note={`${overview.plans.total.toLocaleString("en-IN")} in all, ${overview.plans.shared} shared`} />
            <Stat href="/people?show=travellers" icon="people" label="Travellers" value={overview.travellers} note={overview.suspended ? `${overview.suspended} suspended` : "None suspended"} />
            <Stat href="/people?show=creators" icon="video" label="Creators" value={overview.creators} note={`${count(overview.creatorTrips, "trip")} live`} />
            <Stat href="/ai" icon="spark" label="AI requests today" value={overview.ai.asks} note={overview.ai.paused ? "AI is paused" : `From ${count(overview.ai.people, "member")} and guests`} />
          </div>
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <div className="order-2 grid gap-4 lg:order-none">
              <div id="trips">
                <Card title="Trips planned" description={`${overview.plans.month.toLocaleString("en-IN")} in the last 30 days`}>
                  <TripsChart days={overview.plans.daily} />
                </Card>
              </div>
              <Card title="Where people want to go" description="Trips planned in the last 30 days">
                {overview.topPlaces.length > 0 ? <BarList rows={overview.topPlaces} /> : <p className="text-muted">No trips planned yet.</p>}
              </Card>
            </div>
            <div className="grid gap-4">
              <NeedsYou overview={overview} />
              <Card title="The app right now">
                <dl className="grid gap-3 text-[13px]">
                  <State label="Countries open to creators" value={String(data.settings.app.enabledCountries.length)} href="/countries" />
                  <State label="Stories" value={data.settings.api.contentPublished ? "Public" : "Hidden"} href="/settings" />
                  <State label="Maps" value={data.settings.app.mapsEnabled ? "On" : "Off"} href="/settings" />
                  <State label="AI" value={overview.ai.paused ? "Paused" : "On"} href="/ai" />
                </dl>
              </Card>
              <Card title="Latest changes">
                {data.history.length === 0 ? <p className="text-[13px] text-muted">Nothing changed yet.</p> : null}
                <ul className="grid gap-3 text-[13px]">
                  {data.history.slice(0, 4).map((row) => (
                    <li key={`${row.at}${row.text}`} className="grid">
                      <span className="line-clamp-2">{row.text}</span>
                      <span className="text-xs text-muted">{ago(row.at)}</span>
                    </li>
                  ))}
                </ul>
                {data.history.length > 4 ? (
                  <Link href="/history" className="mt-3 inline-block text-[13px] font-medium text-data hover:underline">
                    See all
                  </Link>
                ) : null}
              </Card>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}

function Stat({ href, icon, label, value, note }: { href: string; icon: IconName; label: string; value: number; note: string }) {
  return (
    <Link href={href} className="grid content-start gap-2 rounded-xl border border-line bg-paper p-4 transition-colors hover:border-[#9fb5bb] sm:p-5">
      <span className="flex items-center gap-2 text-[13px] text-muted">
        <Icon name={icon} />
        {label}
      </span>
      <span className="text-[28px] leading-8 font-semibold tracking-tight">{value.toLocaleString("en-IN")}</span>
      <span className="text-xs text-muted">{note}</span>
    </Link>
  );
}

function State({ label, value, href }: { label: string; value: string; href: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd>
        <Link href={href} className="font-medium hover:underline">
          {value}
        </Link>
      </dd>
    </div>
  );
}

function NeedsYou({ overview }: { overview: DeskOverview }) {
  const due = overview.rulesDue;
  const lines: { href: string; icon: IconName; title: string; note: string }[] = [
    ...(overview.ai.paused ? [{ href: "/ai", icon: "spark" as const, title: "AI is paused", note: "Turn it back on when you are ready" }] : []),
    ...(overview.emailOn === false ? [{ href: "/creator-setup", icon: "megaphone" as const, title: "Invite emails are off", note: "Links still work" }] : []),
    ...(overview.waiting > 0 ? [{ href: "/waitlist", icon: "inbox" as const, title: `${count(overview.waiting, "creator")} waiting to join`, note: "Read and accept their requests" }] : []),
    ...(overview.applications ? [{ href: "/approvals", icon: "check" as const, title: `${count(overview.applications, "creator")} to approve`, note: "Nobody sees their page until you do" }] : []),
    ...(overview.calls ? [{ href: "/callbacks", icon: "clock" as const, title: `${count(overview.calls, "person", "people")} waiting for a call`, note: "Call them at the time they chose" }] : []),
    ...(overview.owed > 0 ? [{ href: "/money", icon: "wallet" as const, title: `${rupees(overview.owed)} owed to creators`, note: "For finished orders" }] : []),
    ...(due.length > 0 ? [{ href: "/travel-info", icon: "passport" as const, title: `${count(due.length, "country", "countries")} without fresh visa rules`, note: due.slice(0, 4).join(", ") + (due.length > 4 ? ` and ${due.length - 4} more` : "") }] : []),
  ];
  return (
    <Card title="Needs you" flush>
      {lines.length === 0 ? (
        <Empty icon="check" title="All done">
          Nothing needs you right now.
        </Empty>
      ) : (
        <ul className="divide-y divide-line border-t border-line">
          {lines.map((line) => (
            <li key={line.href}>
              <Link href={line.href} className="flex items-center gap-3 px-5 py-3 last:rounded-b-xl hover:bg-canvas">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-warn-soft text-warn">
                  <Icon name={line.icon} />
                </span>
                <span className="grid min-w-0 flex-1">
                  <span className="font-medium">{line.title}</span>
                  <span className="truncate text-xs text-muted">{line.note}</span>
                </span>
                <Icon name="right" className="size-4 text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
