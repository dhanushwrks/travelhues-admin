"use client";

import Link from "next/link";
import { useState } from "react";

import { Field, PrimaryButton, QuietButton, controlClass } from "@/components/fields";
import { Icon } from "@/components/icon";
import { Loading, Modal } from "@/components/page-parts";
import { adminApi } from "@/lib/api";
import type { InviteInput } from "@/lib/types";
import { useDesk } from "@/lib/use-desk";

const nothing = { name: "", country: "", instagram: "", youtube: "" };

/**
 * Emails a creator their invite, or makes only a link to copy. `onCreate` answers true when it worked.
 * `known`: they asked to join, so we have their name and links already.
 */
export function InviteForm({ known = false, countries = [], emailOn = true, onCreate }: { known?: boolean; /** Off: only links can be made. */ emailOn?: boolean; countries?: [code: string, name: string][]; onCreate: (input: InviteInput) => Promise<boolean> }) {
  const [email, setEmail] = useState("");
  const [person, setPerson] = useState(nothing);
  const set = (change: Partial<typeof nothing>) => setPerson((row) => ({ ...row, ...change }));
  const [days, setDays] = useState("14");
  const [pending, setPending] = useState(false);
  const [preview, setPreview] = useState(false);

  async function create(input: InviteInput) {
    setPending(true);
    if (await onCreate(input)) {
      setEmail("");
      setPerson(nothing);
    }
    setPending(false);
  }

  return (
    <form
      className="grid gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        void create({ expiresInDays: Number(days), ...(emailOn ? { email: email.trim() } : {}), ...person });
      }}
    >
      <div className={known ? "grid gap-3 sm:grid-cols-[minmax(0,1fr)_120px]" : "grid gap-3"}>
        {emailOn ? (
          <Field label="Creator's email">
            <input className={controlClass} type="email" value={email} maxLength={200} required autoComplete="off" onChange={(event) => setEmail(event.target.value)} />
          </Field>
        ) : (
          <p className="rounded-lg bg-warn-soft px-3.5 py-2.5 text-[13px] text-warn">
            Email is off, so make a link and send it yourself.{" "}
            <Link href="/creator-setup" className="font-medium underline">
              Turn on email
            </Link>
          </p>
        )}
        {known ? null : (
          <>
            <Field label="Name" hint={emailOn ? "The email starts with their first name." : undefined}>
              <input className={controlClass} value={person.name} maxLength={80} autoComplete="off" onChange={(event) => set({ name: event.target.value })} />
            </Field>
            <Field label="Country">
              <select className={controlClass} value={person.country} onChange={(event) => set({ country: event.target.value })}>
                <option value="">Not sure</option>
                {countries.map(([code, name]) => (
                  <option key={code} value={code}>
                    {name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Instagram">
              <input className={controlClass} value={person.instagram} maxLength={100} autoComplete="off" placeholder="@name" onChange={(event) => set({ instagram: event.target.value })} />
            </Field>
            <Field label="YouTube" hint="What you fill in is ready for them on the join page. They can change it.">
              <input className={controlClass} value={person.youtube} maxLength={200} autoComplete="off" placeholder="@channel" onChange={(event) => set({ youtube: event.target.value })} />
            </Field>
          </>
        )}
        <Field label="Link works for">
          <select className={controlClass} value={days} onChange={(event) => setDays(event.target.value)}>
            {["3", "7", "14", "30"].map((value) => (
              <option key={value} value={value}>
                {value} days
              </option>
            ))}
          </select>
        </Field>
      </div>
      <div className="flex flex-wrap gap-2">
        <PrimaryButton type="submit" disabled={pending}>
          {emailOn ? (pending ? "Sending" : "Send invite") : "Make and copy a link"}
        </PrimaryButton>
        {emailOn ? (
          <QuietButton type="button" disabled={pending} onClick={() => void create({ expiresInDays: Number(days), ...person })}>
            <Icon name="copy" />
            Only copy a link
          </QuietButton>
        ) : null}
        <QuietButton type="button" onClick={() => setPreview(true)}>
          Preview email
        </QuietButton>
      </div>
      {preview ? <Preview name={person.name.trim()} onClose={() => setPreview(false)} /> : null}
    </form>
  );
}

function Preview({ name, onClose }: { name: string; onClose: () => void }) {
  const [load] = useState(() => () => adminApi.previewInvite(name));
  const { data: mail, error } = useDesk(load);
  return (
    <Modal title={mail?.subject ?? "Invite email"} wide onClose={onClose}>
      {error ? <p className="text-danger">{error}</p> : null}
      {mail ? (
        // Shown as mail apps do: no scripts, and links go nowhere.
        <iframe title="Invite email" sandbox="" srcDoc={mail.html} className="h-[68dvh] w-full rounded-lg border border-line" />
      ) : error ? null : (
        <Loading rows={6} />
      )}
    </Modal>
  );
}

/** Sends the email of an invite again, to the same address or a corrected one. */
export function SendAgain({ to, onSend }: { to: string; onSend: (email: string) => Promise<boolean> }) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  return (
    <>
      <QuietButton type="button" onClick={() => setOpen(true)}>
        {to ? "Send again" : "Email it"}
      </QuietButton>
      {open ? (
        <Modal title={to ? "Send the invite again" : "Email this invite"} onClose={() => setOpen(false)}>
          <form
            className="grid gap-4"
            onSubmit={async (event) => {
              event.preventDefault();
              setPending(true);
              await onSend(email.trim());
              setPending(false);
              setOpen(false);
            }}
          >
            <Field label={to ? "Another email address" : "Creator's email"} hint={to ? `Leave it empty to use ${to} again.` : undefined}>
              <input className={controlClass} type="email" value={email} maxLength={200} required={!to} autoComplete="off" onChange={(event) => setEmail(event.target.value)} />
            </Field>
            <div className="flex justify-end">
              <PrimaryButton type="submit" disabled={pending}>
                {pending ? "Sending" : "Send invite"}
              </PrimaryButton>
            </div>
          </form>
        </Modal>
      ) : null}
    </>
  );
}
