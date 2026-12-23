"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { Notice, PrimaryButton, QuietButton } from "@/components/fields";
import { Icon } from "@/components/icon";
import { Avatar, Badge, Card, Empty, Loading, PageHead, Tabs } from "@/components/page-parts";
import { adminApi } from "@/lib/api";
import { day, plainLink } from "@/lib/format";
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
    <div className="grid gap-5">
      <PageHead title="Referrals">
        Creators that travellers want on Travelhues. Write to them, then send an invite link from the{" "}
        <Link href="/waitlist" className="underline">
          waitlist
        </Link>
        . Applying and joining show up here by themselves when the profile link is the same.
      </PageHead>
      <Tabs tabs={views.map((item) => ({ id: item.id, label: item.label, count: rows ? inView(item.id).length : undefined }))} value={view} onChange={setView} />
      <Notice error={error} saved={saved} />
      {rows === null && !error ? <Loading /> : null}
      {rows ? (
        <Card flush>
          {visible.length === 0 ? (
            <Empty icon="heart" title="Nobody here">
              {rows.length === 0 ? "Creators that travellers refer in the app show up here." : undefined}
            </Empty>
          ) : (
            <ul className="divide-y divide-line">
              {visible.map((row) => (
                <li key={row.id} className="flex flex-wrap items-start gap-x-4 gap-y-3 px-5 py-4">
                  <Avatar name={row.name} />
                  <div className="grid min-w-0 flex-1 basis-64 gap-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{row.name}</span>
                      <Badge tone={row.stage === "joined" ? "good" : row.stage === "applied" ? "warn" : "plain"}>{stageNames[row.stage]}</Badge>
                      {row.times > 1 ? <Badge tone="good">Named by {row.times} travellers</Badge> : null}
                    </span>
                    <a href={row.url} className="flex w-fit items-center gap-1 text-[13px] break-all text-data hover:underline" target="_blank" rel="noreferrer nofollow">
                      {plainLink(row.url)}
                      <Icon name="external" className="size-3.5" />
                    </a>
                    {row.note ? <p className="max-w-xl">{row.note}</p> : null}
                    <span className="text-[13px] text-muted">
                      {row.by ? `From @${row.by}` : "From a deleted account"}, {day(row.createdAt)}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {row.stage === "sent" ? (
                      <PrimaryButton type="button" onClick={() => void mark(row, "contacted", "Marked as contacted")}>
                        I contacted them
                      </PrimaryButton>
                    ) : null}
                    {row.stage === "sent" || row.stage === "contacted" || row.stage === "closed" ? (
                      <QuietButton type="button" onClick={() => void (row.stage === "closed" ? mark(row, "new", "Opened again") : mark(row, "declined", "Closed"))}>
                        {row.stage === "closed" ? "Open again" : "Close"}
                      </QuietButton>
                    ) : null}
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
