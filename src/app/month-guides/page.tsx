"use client";

import { useEffect, useState } from "react";

import { Notice, PrimaryButton, QuietButton } from "@/components/fields";
import { Badge, Card, Empty, Loading, Modal, PageHead } from "@/components/page-parts";
import { adminApi } from "@/lib/api";
import { ago, count, day } from "@/lib/format";
import type { GuideLine, MonthGuide } from "@/lib/types";
import { useDesk } from "@/lib/use-desk";

const badges: Record<MonthGuide["status"], React.ReactNode> = {
  live: <Badge tone="good">Live</Badge>,
  review: <Badge tone="warn">Read before it goes live</Badge>,
  writing: <Badge>Being written</Badge>,
  hidden: <Badge tone="danger">Hidden</Badge>,
};

const sections: [string, (data: NonNullable<MonthGuide["data"]>) => GuideLine[]][] = [
  ["When to visit", (data) => data.why],
  ["Festivals and holidays", (data) => data.festivals],
  ["Need to know", (data) => data.know],
  ["Getting there", (data) => data.arriving],
  ["Getting around", (data) => data.around],
  ["Scam alerts", (data) => data.scams],
  ["Also take care", (data) => data.safety],
  ["Food to try", (data) => data.food],
];

export default function MonthGuidesPage() {
  const { data, error, saved, pending, run } = useDesk(adminApi.monthGuides);
  const [openId, setOpenId] = useState("");
  const open = data?.guides.find((row) => row.id === openId);
  const running = data?.running ?? false;

  // A run takes some minutes: show the guides as they come in.
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => void run(adminApi.monthGuides, ""), 10_000);
    return () => clearInterval(timer);
    // `run` is new on every render and only wraps the call.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  const setStatus = (row: MonthGuide, status: "live" | "hidden") => run(() => adminApi.setMonthGuide(row.id, status), status === "live" ? `${row.place} is live` : `Hid ${row.place}`);
  const buttons = (row: MonthGuide) => (
    <>
      {row.data && row.status !== "live" ? (
        <QuietButton type="button" disabled={pending} onClick={() => void setStatus(row, "live")}>
          Put live
        </QuietButton>
      ) : null}
      {row.status !== "hidden" ? (
        <QuietButton type="button" disabled={pending} onClick={() => void setStatus(row, "hidden")}>
          Hide
        </QuietButton>
      ) : null}
    </>
  );

  return (
    <div className="grid gap-5">
      <PageHead title="Monthly best places">
        Once a week the server picks the best places for the coming month and writes a guide to each from open sources. The app’s Home shows the live ones.
      </PageHead>
      <Notice error={error} saved={saved} />
      {!data && !error ? <Loading /> : null}
      {data ? (
        <Card
          title={data.month}
          description={
            running
              ? "Working on it now. This takes some minutes."
              : [
                  data.lastRunAt ? `Places last picked ${ago(data.lastRunAt)}.` : "Nothing picked for this month yet.",
                  !data.on ? "The weekly run is switched off on the server." : data.nextRunAt ? `Next on ${day(data.nextRunAt)}.` : "",
                ].join(" ")
          }
          actions={
            <PrimaryButton type="button" disabled={pending || running} onClick={() => void run(adminApi.runMonthGuides, "Started")}>
              {running ? "Running" : "Run now"}
            </PrimaryButton>
          }
          flush
        >
          {data.problem && !running ? <p className="mx-5 mb-4 rounded-lg bg-warn-soft px-4 py-3 text-warn">The last run stopped: {data.problem}. What is done is kept.</p> : null}
          {data.guides.length === 0 ? <Empty icon="globe" title="No guides yet" /> : null}
          <ul className="divide-y divide-line border-t border-line empty:hidden">
            {data.guides.map((row) => (
              <li key={row.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-4">
                <div className="grid min-w-0 flex-1 basis-64 gap-1">
                  <span className="flex flex-wrap items-center gap-2 font-medium">
                    {row.place}, {row.country} {badges[row.status]}
                  </span>
                  <span className="text-[13px] text-muted">{row.reason}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {row.data ? (
                    <QuietButton type="button" onClick={() => setOpenId(row.id)}>
                      Read
                    </QuietButton>
                  ) : null}
                  {buttons(row)}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
      {open?.data ? (
        <Modal title={`${open.place}, ${open.country}`} wide onClose={() => setOpenId("")}>
          <p>{open.summary}</p>
          {open.data.ease ? (
            <p className="text-muted">
              Without your own vehicle: {open.data.ease.level.toLowerCase()}. {open.data.ease.text}
            </p>
          ) : null}
          {sections.map(([title, pick]) => {
            const lines = pick(open.data!);
            return (
              <section key={title} className="grid gap-2">
                <h3 className="font-semibold">{title}</h3>
                {lines.length === 0 ? <p className="text-muted">Nothing found in the sources.</p> : null}
                <ul className="grid gap-3">
                  {lines.map((line) => (
                    <li key={`${line.title} ${line.text}`} className="grid gap-0.5">
                      <span className="font-medium">
                        {[line.mode, line.title].filter(Boolean).join(": ")}
                        {line.when ? `, ${line.when}` : ""}
                      </span>
                      <span>{line.text}</span>
                      {line.source.url ? (
                        <a href={line.source.url} target="_blank" rel="noreferrer" className="w-fit text-[13px] text-muted underline">
                          {line.source.label}
                        </a>
                      ) : (
                        <span className="text-[13px] text-muted">{line.source.label}</span>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
          <p className="text-[13px] text-muted">
            {count(open.data.points.length, "place")} on the map. Most read about: {open.data.trending.map((row) => row.name).join(", ") || "nothing"}.
          </p>
          <div className="flex flex-wrap gap-2">{buttons(open)}</div>
        </Modal>
      ) : null}
    </div>
  );
}
