"use client";

import Link from "next/link";
import { useState } from "react";

import { BareButton, Field, Notice, QuietButton, controlClass } from "@/components/fields";
import { Icon } from "@/components/icon";
import { Badge, Card, Loading, PageHead } from "@/components/page-parts";
import { adminApi } from "@/lib/api";
import { problem } from "@/lib/format";
import { useDesk } from "@/lib/use-desk";

/** What inviting creators needs. Keys are typed on the server, never here. */
export default function CreatorSetupPage() {
  const { data, error } = useDesk(adminApi.creatorSetup);
  if (!data) {
    return (
      <div className="grid gap-5">
        <PageHead title="Creator setup" />
        {error ? <Notice error={error} saved="" /> : <Loading rows={4} />}
      </div>
    );
  }
  const { email, instagram, youtube } = data;
  const instagramOn = instagram.missing.length === 0 && !instagram.wrongReturnUrl;
  return (
    <div className="grid max-w-3xl gap-4">
      <PageHead title="Creator setup">What inviting creators needs, and what is still missing. Keys go in the server’s .env file. Do not send them to anyone or type them here.</PageHead>

      <Card title="Invite emails" description={`From ${email.from}`} actions={<State on={email.missing.length === 0} />}>
        {email.missing.length === 0 ? (
          <TestEmail />
        ) : (
          <Steps note="Until then, make a link on the waitlist page and send it yourself.">
            <li>
              Add travelhues.in at <Out href="https://resend.com/domains">Resend</Out> and wait until it says verified.
            </li>
            <li>
              Make a key at <Out href="https://resend.com/api-keys">Resend</Out> that can only send.
            </li>
            <li>
              Add it to .env on the server, then restart the API.
              <Names names={email.missing} />
            </li>
          </Steps>
        )}
      </Card>

      <Card title="Instagram" description="Creators connect their account, so you see real follower numbers." actions={<State on={instagramOn} />}>
        {instagramOn ? (
          <p className="text-[13px] text-muted">Until Meta has reviewed the app, only accounts added as testers there can connect.</p>
        ) : (
          <Steps note="Until then, creators type their Instagram name and no numbers show.">
            <li>
              Make an app at <Out href="https://developers.facebook.com/apps">Meta for Developers</Out> and add Instagram login to it.
            </li>
            <li>
              Give it this return address. It has to match exactly.
              <Copy text={instagram.returnUrl} />
            </li>
            {instagram.missing.length > 0 ? (
              <li>
                Add these to .env on the server, then restart the API. The redirect URL is the address above.
                <Names names={instagram.missing} />
              </li>
            ) : null}
            {instagram.wrongReturnUrl ? (
              <li className="text-danger">
                INSTAGRAM_REDIRECT_URL on the server is a different address. Change it to the one above.
              </li>
            ) : null}
            <li>Ask Meta to review the app. Creators outside your team can connect after that.</li>
          </Steps>
        )}
      </Card>

      <Card title="YouTube" description="Shows the subscribers and videos of the channel a creator adds." actions={<State on={youtube.missing.length === 0} />}>
        {youtube.missing.length > 0 ? (
          <Steps note="Until then, the channel shows without numbers.">
            <li>
              Add this to .env on the server, then restart the API.
              <Names names={youtube.missing} />
            </li>
          </Steps>
        ) : (
          <p className="text-[13px] text-muted">The numbers are real, but do not prove the channel is theirs.</p>
        )}
      </Card>

      <Card title="Approval" description="New creators can set up everything in the app. Travellers see nothing of theirs until you approve." actions={<Badge tone="good">Always on</Badge>}>
        <Link href="/approvals" className="text-[13px] font-medium text-data hover:underline">
          Go to approvals
        </Link>
      </Card>
    </div>
  );
}

const State = ({ on }: { on: boolean }) => <Badge tone={on ? "good" : "warn"}>{on ? "On" : "Not set up"}</Badge>;

function Steps({ note, children }: { note: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-4">
      <ol className="grid list-decimal gap-3 pl-5 marker:text-muted">{children}</ol>
      <p className="text-[13px] text-muted">{note}</p>
    </div>
  );
}

function Out({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="font-medium text-data hover:underline">
      {children}
    </a>
  );
}

const Names = ({ names }: { names: string[] }) => names.map((name) => <Copy key={name} text={name} />);

function Copy({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <span className="mt-1.5 flex items-center justify-between gap-2 rounded-lg bg-canvas pl-3">
      <code className="min-w-0 py-2 text-[13px] break-all">{text}</code>
      <BareButton
        type="button"
        aria-label={`Copy ${text}`}
        onClick={() =>
          navigator.clipboard.writeText(text).then(
            () => setCopied(true),
            () => undefined,
          )
        }
      >
        <Icon name={copied ? "check" : "copy"} />
        {copied ? "Copied" : "Copy"}
      </BareButton>
    </span>
  );
}

function TestEmail() {
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  return (
    <form
      className="grid gap-3"
      onSubmit={async (event) => {
        event.preventDefault();
        setPending(true);
        setError("");
        setSaved("");
        try {
          await adminApi.sendTestEmail(email.trim());
          setSaved("Test sent. Look in your inbox, and in spam");
        } catch (caught) {
          setError(problem(caught, "Could not send the test"));
        } finally {
          setPending(false);
        }
      }}
    >
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-56 flex-1">
          <Field label="Send yourself a test">
            <input className={controlClass} type="email" value={email} maxLength={200} required autoComplete="email" onChange={(event) => setEmail(event.target.value)} />
          </Field>
        </div>
        <QuietButton type="submit" disabled={pending}>
          {pending ? "Sending" : "Send test"}
        </QuietButton>
      </div>
      <Notice error={error} saved={saved} />
    </form>
  );
}
