"use client";

import { useEffect, useState } from "react";

import { BareButton, Notice, PrimaryButton, QuietButton } from "@/components/fields";
import { Icon } from "@/components/icon";
import { InviteForm, SendAgain } from "@/components/invite-form";
import { Avatar, Badge, Card, ConfirmButton, Empty, Loading, PageHead, Tabs } from "@/components/page-parts";
import { PersonalDetails } from "@/components/personal-details";
import { adminApi, apiBase } from "@/lib/api";
import { ago, plainLink, problem } from "@/lib/format";
import type { CreatorInvite, InviteInput, InviteMail, WaitlistRequest } from "@/lib/types";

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
  const [countryNames, setCountryNames] = useState<Map<string, string>>(new Map());
  const [emailOn, setEmailOn] = useState(true);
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
    // A server without this page can still try to send.
    adminApi
      .creatorSetup()
      .then((setup) => {
        if (active) setEmailOn(setup.email.missing.length === 0);
      })
      .catch(() => undefined);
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

  /** The invite works whatever happens to the email, so what went wrong is said next to the link. */
  async function createInvite(input: InviteInput, waitlistId?: string) {
    setError("");
    setSaved("");
    try {
      const invite = await adminApi.createInvite({ ...input, waitlistId });
      await reload();
      if (input.email && invite.mail?.state === "sent") setSaved(`Invite sent to ${invite.mail.to}`);
      else {
        await copyInvite(invite.url);
        if (input.email) setError(`The link is made and copied, but the email did not go out. ${invite.mail?.problem ?? "The server cannot send email yet"}.`);
        else setSaved("Invite link copied");
      }
      return true;
    } catch (caught) {
      setError(problem(caught, "Could not make the invite"));
      return false;
    }
  }

  async function sendInvite(token: string, email: string) {
    setError("");
    setSaved("");
    try {
      const mail = await adminApi.sendInvite(token, email);
      await reload();
      if (mail.state === "sent") setSaved(`Invite sent to ${mail.to}`);
      else setError(`The email did not go out. ${mail.problem}.`);
      return true;
    } catch (caught) {
      setError(problem(caught, "Could not send the email"));
      return false;
    }
  }

  const visible = requests?.filter((request) => request.status === view) ?? [];

  return (
    <div className="grid gap-5">
      <PageHead title="Waitlist">Read a request, accept it, then send an invite. Its link is how a creator opens an account, and it expires.</PageHead>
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
                    <InviteForm known emailOn={emailOn} onCreate={(input) => createInvite(input, request.id)} />
                  </div>
                ) : null}
              </article>
            </Card>
          ))}
        </div>
        <Card title="Invite a creator" description={emailOn ? "We email them their link, a look at their page and early access. No request needed." : "They set up their page from the link. No request needed."} flush>
          <div className="px-5 pb-4">
            <InviteForm emailOn={emailOn} countries={[...countryNames]} onCreate={(input) => createInvite(input)} />
          </div>
          {invites?.length === 0 ? <p className="border-t border-line px-5 py-4 text-[13px] text-muted">No invites yet.</p> : null}
          <ul className="divide-y divide-line border-t border-line empty:hidden">
            {invites?.map((invite) => {
              const state = inviteState(invite);
              return (
                <li key={invite.token} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
                  <span className="grid gap-0.5">
                    <Badge tone={state === "Open" ? "good" : "plain"}>{state}</Badge>
                    <span className="text-xs text-muted">Until {formatDate(invite.expiresAt.slice(0, 10))}</span>
                    {invite.mail ? <MailLine mail={invite.mail} /> : null}
                  </span>
                  <span className="flex flex-wrap gap-1">
                    {state === "Open" && emailOn && invite.mail !== undefined ? <SendAgain to={invite.mail?.to ?? ""} onSend={(email) => sendInvite(invite.token, email)} /> : null}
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

function MailLine({ mail }: { mail: InviteMail }) {
  if (mail.state === "sent") return <span className="text-xs text-muted">{`Sent to ${mail.to}, ${ago(mail.sentAt ?? "").toLowerCase()}`}</span>;
  return <span className="text-xs text-danger">{`Not sent to ${mail.to}. ${mail.problem}`}</span>;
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

