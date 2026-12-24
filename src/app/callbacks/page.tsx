"use client";

import { useState } from "react";

import { Notice, PrimaryButton, QuietButton } from "@/components/fields";
import { Badge, Card, Empty, Loading, PageHead, Tabs } from "@/components/page-parts";
import { PersonalDetails } from "@/components/personal-details";
import { adminApi } from "@/lib/api";
import { ago } from "@/lib/format";
import type { CallbackRequest } from "@/lib/types";
import { useDesk } from "@/lib/use-desk";

const views = [
  { id: "new", label: "To call" },
  { id: "called", label: "Called" },
  { id: "closed", label: "Closed" },
] as const;

const slots = { morning: "9 to 12", afternoon: "12 to 4", evening: "4 to 8" };

/** The place part of "Asia/Calcutta", which browsers still use for India. */
const placeOf = (zone: string) => (zone.split("/").at(-1) ?? zone).replaceAll("_", " ").replace("Calcutta", "Kolkata");
const dayName = (value: string) => new Date(`${value}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const isPast = (row: CallbackRequest) => row.day < new Date().toLocaleDateString("en-CA", { timeZone: row.timeZone });

export default function CallbacksPage() {
  const { data, error, saved, pending, run } = useDesk(adminApi.callbacks);
  const [view, setView] = useState<CallbackRequest["status"]>("new");
  const inView = (status: string) => data?.filter((row) => row.status === status) ?? [];
  const order = ["morning", "afternoon", "evening"];
  // The next call first.
  const visible = inView(view).sort((a, b) => a.day.localeCompare(b.day) || order.indexOf(a.slot) - order.indexOf(b.slot));
  const mark = (row: CallbackRequest, status: CallbackRequest["status"], message: string) => void run(() => adminApi.setCallbackStatus(row.id, status), message);

  return (
    <div className="grid gap-5">
      <PageHead title="Callbacks">People who asked for a call on the partner page. Their number is deleted 30 days after the call.</PageHead>
      <Notice error={error} saved={saved} />
      <Tabs tabs={views.map((item) => ({ ...item, count: data ? inView(item.id).length : undefined }))} value={view} onChange={setView} />
      {!data && !error ? <Loading /> : null}
      {data ? (
        <Card flush>
          {visible.length === 0 ? (
            <Empty icon="clock" title={view === "new" ? "Nobody is waiting for a call" : "Nobody here"} />
          ) : (
            <ul className="divide-y divide-line">
              {visible.map((row) => (
                <li key={row.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-4">
                  <div className="grid min-w-0 flex-1 basis-64 gap-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">
                        {dayName(row.day)}, {slots[row.slot]}
                      </span>
                      {row.status === "new" && isPast(row) ? <Badge tone="warn">Time has passed</Badge> : null}
                      {row.invited ? <Badge tone="good">Has an invite</Badge> : null}
                    </span>
                    <span className="text-[13px] text-muted">
                      {row.name}, {row.phone}, {row.email}
                    </span>
                    <span className="text-[13px] text-muted">
                      Time in {placeOf(row.timeZone)}. Asked {ago(row.createdAt).toLowerCase()}
                      {row.hasNote ? ", with a note" : ""}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <PersonalDetails
                      who={row.name}
                      load={async (reason) => {
                        const person = await adminApi.callbackDetails(row.id, reason);
                        return [
                          { label: "Name", value: person.name },
                          { label: "Phone", value: person.phone },
                          { label: "Email", value: person.email },
                          { label: "Note", value: person.note },
                        ];
                      }}
                    />
                    {row.status === "new" ? (
                      <>
                        <PrimaryButton type="button" disabled={pending} onClick={() => mark(row, "called", "Marked as called")}>
                          I called them
                        </PrimaryButton>
                        <QuietButton type="button" disabled={pending} onClick={() => mark(row, "closed", "Closed")}>
                          Close
                        </QuietButton>
                      </>
                    ) : (
                      <QuietButton type="button" disabled={pending} onClick={() => mark(row, "new", "Back on the list to call")}>
                        Open again
                      </QuietButton>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      ) : null}
    </div>
  );
}
