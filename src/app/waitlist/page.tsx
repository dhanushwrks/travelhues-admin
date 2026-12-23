"use client";

import { useEffect, useState } from "react";

import { BareButton, Notice, PrimaryButton, QuietButton } from "@/components/fields";
import { Icon } from "@/components/icon";
import { Avatar, Badge, Card, ConfirmButton, Empty, Loading, PageHead, Tabs } from "@/components/page-parts";
import { PersonalDetails } from "@/components/personal-details";
import { adminApi, apiBase } from "@/lib/api";
import { plainLink } from "@/lib/format";
import type { CreatorInvite, WaitlistRequest } from "@/lib/types";

const views = [
  { id: "pending", label: "Waiting" },
  { id: "accepted", label: "Accepted" },
  { id: "declined", label: "Declined" },
] as const;

const months = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export default function WaitlistPage() {
  const [requests, setRequests] = useState<WaitlistRequest[] | null>(null);
  const [invites, setInvites] = useState<CreatorInvite[] | null>(null);
  const [view, setView] = useState<(typeof views)[number]["id"]>("pending");
  const [days, setDays] = useState("7");
  const [countryNames, setCountryNames] = useState<Map<string, string>>(new Map());
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");

  async function reload() {
    const [nextRequests, nextInvites] = await Promise.all([adminApi.waitlist(), adminApi.invites()]);
    setRequests(nextRequests);
    setInvites(nextInvites);
  }

  useEffect(() => {
    let active = true;
    Promise.all([adminApi.waitlist(), adminApi.invites()])
      .then(([nextRequests, nextInvites]) => {
        if (!active) return;
        setRequests(nextRequests);
        setInvites(nextInvites);
      })
      .catch((caught: unknown) => {
        if (active) setError(caught instanceof Error ? caught.message : "Could not load the waitlist");
      });
    fetch(`${apiBase}/countries`)
      .then((response) => (response.ok ? response.json() : []))
      .then((countries: { code: string; name: string }[]) => {
        if (active) setCountryNames(new Map(countries.map((country) => [country.code, country.name])));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  async function run(action: () => Promise<void>, message: string) {
    setError("");
    setSaved("");
    try {
      await action();
      await reload();
      setSaved(message);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not update");
    }
  }

  const visible = requests?.filter((request) => request.status === view) ?? [];

  return (
    <div className="grid gap-5">
      <PageHead title="Waitlist">Read a request, accept it, then send an invite link. The link is how a creator opens an account, and it expires.</PageHead>
      <Notice error={error} saved={saved} />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="grid min-w-0 gap-4">
          <Tabs
            tabs={views.map((item) => ({ ...item, count: requests?.filter((request) => request.status === item.id).length }))}
            value={view}
            onChange={setView}
          />
          {requests === null && !error ? <Loading rows={3} /> : null}
          {requests && visible.length === 0 ? (
            <Card flush>
              <Empty icon="inbox" title={view === "pending" ? "No one is waiting" : "Nobody here"}>
                {view === "pending" ? "New requests from creators show up here." : undefined}
              </Empty>
            </Card>
          ) : null}
          {visible.map((request) => (
            <Card key={request.id}>
              <article className="grid gap-4">
                <div className="flex items-center gap-3">
                  <Avatar name={request.name} />
                  <div className="grid min-w-0">
                    <h2 className="text-[15px] font-semibold">{request.name}</h2>
                    <p className="text-[13px] text-muted">
                      @{request.handle}, {countryNames.get(request.country) ?? request.country}
                    </p>
                  </div>
                  <div className="ml-auto">
                    <PersonalDetails
                      who={`@${request.handle}`}
                      load={async (reason) => {
                        const person = await adminApi.requestDetails(request.id, reason);
                        return [
                          { label: "Name", value: person.name },
                          { label: "Date of birth", value: formatDate(person.dateOfBirth) },
                        ];
                      }}
                    />
                  </div>
                </div>
                <p className="max-w-2xl">{request.bio}</p>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px]">
                  {request.socials.map((link) => (
                    <a key={link.url} href={link.url} className="flex items-center gap-1 break-all text-data hover:underline" target="_blank" rel="noreferrer">
                      {plainLink(link.url)}
                      <Icon name="external" className="size-3.5" />
                    </a>
                  ))}
                </div>
                {request.hobbies.length > 0 ? (
                  <ul className="flex flex-wrap gap-1.5">
                    {request.hobbies.map((hobby) => (
                      <li key={hobby}>
                        <Badge>{hobby}</Badge>
                      </li>
                    ))}
                  </ul>
                ) : null}
                {request.status === "pending" ? (
                  <div className="flex flex-wrap gap-2 border-t border-line pt-4">
                    <PrimaryButton type="button" onClick={() => void run(() => adminApi.setWaitlistStatus(request.id, "accepted").then(() => undefined), `Accepted @${request.handle}. Now send an invite`)}>
                      Accept
                    </PrimaryButton>
                    <QuietButton type="button" onClick={() => void run(() => adminApi.setWaitlistStatus(request.id, "declined").then(() => undefined), `Declined @${request.handle}`)}>
                      Decline
                    </QuietButton>
                  </div>
                ) : null}
                {request.status === "accepted" ? (
                  <div className="border-t border-line pt-4">
                    <InviteButton
                      days={days}
                      onDays={setDays}
                      onCreate={() =>
                        void run(async () => {
                          const invite = await adminApi.createInvite({ expiresInDays: Number(days), waitlistId: request.id });
                          await copyInvite(invite.url);
                        }, "Invite link copied")
                      }
                    />
                  </div>
                ) : null}
              </article>
            </Card>
          ))}
        </div>
        <Card title="Invite links" description="You can also send a link without a request." flush>
          <div className="px-5 pb-4">
            <InviteButton
              days={days}
              onDays={setDays}
              onCreate={() =>
                void run(async () => {
                  const invite = await adminApi.createInvite({ expiresInDays: Number(days) });
                  await copyInvite(invite.url);
                }, "Invite link copied")
              }
            />
          </div>
          {invites?.length === 0 ? <p className="border-t border-line px-5 py-4 text-[13px] text-muted">No links yet.</p> : null}
          <ul className="divide-y divide-line border-t border-line empty:hidden">
            {invites?.map((invite) => {
              const state = inviteState(invite);
              return (
                <li key={invite.token} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
                  <span className="grid gap-0.5">
                    <Badge tone={state === "Open" ? "good" : "plain"}>{state}</Badge>
                    <span className="text-xs text-muted">Until {formatDate(invite.expiresAt.slice(0, 10))}</span>
                  </span>
                  <span className="flex gap-1">
                    {state === "Open" ? (
                      <BareButton type="button" onClick={() => void copyInvite(invite.url).then(() => setSaved("Invite link copied"))}>
                        <Icon name="copy" />
                        Copy
                      </BareButton>
                    ) : null}
                    {invite.usedAt ? null : (
                      <ConfirmButton label="Revoke" title="Revoke this link?" effect="Whoever has it can no longer use it to join." onConfirm={() => run(() => adminApi.revokeInvite(invite.token), "Invite revoked")} />
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>
    </div>
  );
}

function InviteButton({ days, onDays, onCreate }: { days: string; onDays: (days: string) => void; onCreate: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <select aria-label="The link works for" className="min-h-10 rounded-lg border border-line bg-paper px-3 text-[13px]" value={days} onChange={(event) => onDays(event.target.value)}>
        {["3", "7", "14", "30"].map((value) => (
          <option key={value} value={value}>
            {value} days
          </option>
        ))}
      </select>
      <PrimaryButton type="button" onClick={onCreate}>
        <Icon name="copy" />
        Create and copy link
      </PrimaryButton>
    </div>
  );
}

async function copyInvite(url: string | undefined) {
  if (!url) return;
  try {
    await navigator.clipboard.writeText(url);
  } catch {
    return;
  }
}

function inviteState(invite: CreatorInvite) {
  if (invite.usedAt) return "Used";
  if (Date.parse(invite.expiresAt) <= Date.now()) return "Expired";
  return "Open";
}

function formatDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return value;
  const month = months[Number(match[2]) - 1];
  if (!month) return value;
  return `${Number(match[3])} ${month} ${match[1]}`;
}

