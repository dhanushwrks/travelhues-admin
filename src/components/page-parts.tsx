"use client";

import { useState } from "react";

import { Field, PrimaryButton, QuietButton, controlClass } from "@/components/fields";

export function PageHead({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1">
      <h1 className="text-3xl font-medium tracking-tight">{title}</h1>
      <p className="max-w-lg text-sm leading-6 text-ink/75">{children}</p>
    </div>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string }[]; value: T; onChange: (id: T) => void }) {
  return (
    <div className="flex flex-wrap gap-5 text-sm">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          aria-pressed={value === tab.id}
          className={value === tab.id ? "text-ink underline decoration-red decoration-2 underline-offset-8" : "text-ink/70"}
          onClick={() => onChange(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

/** A quiet button that opens a short form, because turning something off always needs a reason. */
export function OffWithReason({
  label,
  effect,
  pending,
  onConfirm,
}: {
  label: string;
  effect: string;
  pending: boolean;
  onConfirm: (reason: string) => Promise<boolean>;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  if (!open) {
    return (
      <QuietButton type="button" onClick={() => setOpen(true)}>
        {label}
      </QuietButton>
    );
  }
  return (
    <form
      className="grid w-full max-w-lg gap-3"
      onSubmit={async (event) => {
        event.preventDefault();
        if (await onConfirm(reason.trim())) {
          setOpen(false);
          setReason("");
        }
      }}
    >
      <p className="text-sm text-ink/75">{effect}</p>
      <Field label="Reason">
        <input className={controlClass} value={reason} maxLength={200} onChange={(event) => setReason(event.target.value)} required autoFocus />
      </Field>
      <div className="flex gap-2">
        <PrimaryButton type="submit" disabled={pending || !reason.trim()}>
          {label}
        </PrimaryButton>
        <QuietButton type="button" onClick={() => setOpen(false)}>
          Cancel
        </QuietButton>
      </div>
    </form>
  );
}
