"use client";

import { useState } from "react";

import { Notice } from "@/components/fields";
import { Icon } from "@/components/icon";
import { Avatar, Badge, Card, ConfirmButton, Empty, Loading, OffWithReason, PageHead, Tabs } from "@/components/page-parts";
import { PersonalDetails } from "@/components/personal-details";
import { adminApi } from "@/lib/api";
import { ago, count, countryName, plainLink } from "@/lib/format";
import type { Application, Channel } from "@/lib/types";
import { useDesk } from "@/lib/use-desk";

const views = [
  { id: "pending", label: "To approve" },
  { id: "approved", label: "Approved" },
  { id: "declined", label: "Declined" },
] as const;

const offers: Record<string, string> = { trips: "Share trips", services: "Help people plan", groups: "Host group trips", videos: "Post videos", links: "Recommend products" };

export default function ApprovalsPage() {
  const { data, error, saved, pending, run } = useDesk(adminApi.applications);
  const [view, setView] = useState<Application["status"]>("pending");
  const [unsent, setUnsent] = useState("");
  const visible = data?.filter((row) => row.status === view) ?? [];

  function decide(row: Application, answer: () => Promise<{ applications: Application[]; emailed: boolean }>, message: string) {
    setUnsent("");
    return run(async () => {
      const { applications, emailed } = await answer();
      if (!emailed) setUnsent(`${message}. The email to @${row.username} did not go out. They see your answer in the app.`);
      return applications;
    }, message);
  }

  return (
    <div className="grid gap-5">
      <PageHead title="Approvals">New creators who set up their page from an invite. They can use the app, but travellers see nothing of theirs until you approve.</PageHead>
      <Notice error={error} saved={saved} />
      {unsent ? <p className="rounded-lg bg-warn-soft px-3.5 py-2.5 text-warn">{unsent}</p> : null}
      <Tabs tabs={views.map((item) => ({ ...item, count: data?.filter((row) => row.status === item.id).length }))} value={view} onChange={setView} />
      {!data && !error ? <Loading rows={3} /> : null}
      {data && visible.length === 0 ? (
        <Card flush>
          <Empty icon="check" title={view === "pending" ? "Nobody is waiting" : "Nobody here"} />
        </Card>
      ) : null}
      {visible.map((row) => (
        <Card key={row.id}>
          <article className="grid gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <Avatar name={row.name} />
              <div className="grid min-w-0">
                <h2 className="text-[15px] font-semibold">{row.name}</h2>
                <p className="text-[13px] text-muted">
                  @{row.username}, {countryName(row.country)}. Sent {ago(row.at).toLowerCase()}
                </p>
              </div>
              <div className="ml-auto">
                <PersonalDetails
                  who={`@${row.username}`}
                  load={async (reason) => {
                    const person = await adminApi.personalDetails(row.id, reason);
                    return [
                      { label: "Email", value: person.email },
                      { label: "Date of birth", value: person.dateOfBirth },
                    ];
                  }}
                />
              </div>
            </div>
            {row.bio ? <p className="max-w-2xl">{row.bio}</p> : null}
            {row.channels.length > 0 ? (
              <ul className="grid gap-3 sm:grid-cols-2">
                {row.channels.map((channel) => (
                  <ChannelBox key={channel.platform} channel={channel} />
                ))}
              </ul>
            ) : null}
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px]">
              {row.socials.map((link) => (
                <a key={link.url} href={link.url} className="flex items-center gap-1 break-all text-data hover:underline" target="_blank" rel="noreferrer">
                  {plainLink(link.url)}
                  <Icon name="external" className="size-3.5" />
                </a>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone={row.emailChecked ? "good" : "warn"}>{row.emailChecked ? "Email checked" : "Email not checked"}</Badge>
              {row.trips > 0 ? <Badge>{count(row.trips, "trip")} ready</Badge> : null}
              {row.offers.map((offer) => (
                <Badge key={offer}>{offers[offer] ?? offer}</Badge>
              ))}
            </div>
            {row.status === "declined" ? <p className="text-[13px] text-muted">Your reason: {row.reason}</p> : null}
            {row.status === "approved" ? null : (
              <div className="flex flex-wrap gap-2 border-t border-line pt-4">
                <ConfirmButton
                  label="Approve"
                  tone="primary"
                  title={`Approve ${row.name}?`}
                  effect="Their page and live trips show to travellers right away. We tell them in the app and by email."
                  disabled={pending}
                  onConfirm={() => decide(row, () => adminApi.approve(row.id), `Approved @${row.username}`)}
                />
                {row.status === "pending" ? (
                  <OffWithReason
                    label="Decline"
                    title={`Decline ${row.name}?`}
                    effect="Their page stays hidden, and they read your reason. You can still approve them later."
                    pending={pending}
                    onConfirm={(reason) => decide(row, () => adminApi.decline(row.id, reason), `Declined @${row.username}`)}
                  />
                ) : null}
              </div>
            )}
          </article>
        </Card>
      ))}
    </div>
  );
}

/** `connected` numbers come from the creator's own sign-in. Others anyone could have typed. */
function ChannelBox({ channel }: { channel: Channel }) {
  const { platform, handle, name, followers, posts, likes, connected } = channel;
  const video = platform === "youtube";
  const facts = [
    { label: video ? "Subscribers" : "Followers", value: followers },
    { label: video ? "Videos" : "Posts", value: posts },
    { label: "Usual likes", value: likes },
  ].filter((fact) => fact.value !== null);
  return (
    <li className="grid content-start gap-2 rounded-lg border border-line p-4">
      <p className="flex flex-wrap items-center gap-2 text-[13px]">
        <span className="font-medium">{video ? "YouTube" : "Instagram"}</span>
        <span className="text-muted">{handle.startsWith("channel/") ? name || "Channel" : `@${handle.replace(/^@/, "")}`}</span>
        <Badge tone={connected ? "good" : "plain"}>{connected ? "Theirs" : "Typed in"}</Badge>
      </p>
      {facts.length > 0 ? (
        <dl className="flex flex-wrap gap-x-6 gap-y-2">
          {facts.map((fact) => (
            <div key={fact.label}>
              <dt className="text-xs text-muted">{fact.label}</dt>
              <dd className="text-lg font-semibold tabular-nums">{fact.value?.toLocaleString("en-IN")}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="text-[13px] text-muted">No numbers. Open the link to look.</p>
      )}
    </li>
  );
}
