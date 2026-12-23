"use client";

import { useEffect, useState } from "react";

import { Field, PrimaryButton, QuietButton, controlClass } from "@/components/fields";
import { Modal } from "@/components/page-parts";
import { problem } from "@/lib/format";

/** Long enough to copy an email, short enough for a screen left open. */
const shownFor = 60;

type Line = { label: string; value: string };

/**
 * Personal details are hidden everywhere on this site. This asks why someone
 * needs them, writes that in the history, and shows them for a minute.
 */
export function PersonalDetails({ who, load }: { who: string; load: (reason: string) => Promise<Line[]> }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <QuietButton type="button" onClick={() => setOpen(true)}>
        Show details
      </QuietButton>
      {open ? (
        <Modal title={`Personal details of ${who}`} onClose={() => setOpen(false)}>
          <Details load={load} onClose={() => setOpen(false)} />
        </Modal>
      ) : null}
    </>
  );
}

function Details({ load, onClose }: { load: (reason: string) => Promise<Line[]>; onClose: () => void }) {
  const [reason, setReason] = useState("");
  const [lines, setLines] = useState<Line[] | null>(null);
  const [left, setLeft] = useState(shownFor);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!lines) return;
    const end = Date.now() + shownFor * 1000;
    const tick = setInterval(() => {
      const seconds = Math.ceil((end - Date.now()) / 1000);
      if (seconds <= 0) onClose();
      else setLeft(seconds);
    }, 500);
    return () => clearInterval(tick);
  }, [lines, onClose]);

  if (lines) {
    return (
      <>
        <dl className="grid gap-3">
          {lines.map((line) => (
            <div key={line.label} className="grid gap-0.5">
              <dt className="text-[13px] text-muted">{line.label}</dt>
              <dd className="font-medium break-all">{line.value || "Not given"}</dd>
            </div>
          ))}
        </dl>
        <div className="flex items-center justify-between gap-4">
          <p className="text-[13px] text-muted">Hides in {left} seconds</p>
          <PrimaryButton type="button" onClick={onClose}>
            Hide now
          </PrimaryButton>
        </div>
      </>
    );
  }

  return (
    <form
      className="grid gap-4"
      onSubmit={async (event) => {
        event.preventDefault();
        setPending(true);
        setError("");
        try {
          setLines(await load(reason.trim()));
        } catch (caught) {
          setError(problem(caught, "Could not show the details"));
          setPending(false);
        }
      }}
    >
      <p className="text-muted">Say why you need them. Your reason is kept in the history.</p>
      <Field label="Reason">
        <input className={controlClass} value={reason} maxLength={200} onChange={(event) => setReason(event.target.value)} required />
      </Field>
      {error ? (
        <p role="alert" className="text-[13px] text-danger">
          {error}
        </p>
      ) : null}
      <div className="flex justify-end gap-2">
        <QuietButton type="button" onClick={onClose}>
          Cancel
        </QuietButton>
        <PrimaryButton type="submit" disabled={pending || !reason.trim()}>
          Show details
        </PrimaryButton>
      </div>
    </form>
  );
}
