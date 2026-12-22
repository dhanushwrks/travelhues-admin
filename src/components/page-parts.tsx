"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

import { DangerButton, Field, PrimaryButton, QuietButton, controlClass } from "@/components/fields";
import { Icon, type IconName } from "@/components/icon";

export function PageHead({
  title,
  children,
  actions,
  back,
}: {
  title: string;
  children?: React.ReactNode;
  actions?: React.ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <header className="grid gap-3">
      {back ? (
        <Link href={back.href} className="flex w-fit items-center gap-1 text-[13px] text-muted hover:text-ink">
          <Icon name="left" className="size-3.5" />
          {back.label}
        </Link>
      ) : null}
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="grid min-w-0 gap-1">
          <h1 className="text-[22px] leading-8 font-semibold tracking-tight text-balance">{title}</h1>
          {children ? <p className="max-w-2xl text-muted">{children}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
      </div>
    </header>
  );
}

export function Card({
  title,
  description,
  actions,
  flush,
  children,
}: {
  title?: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  /** No inner space, for lists and tables. */
  flush?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <section className="min-w-0 rounded-xl border border-line bg-paper">
      {title ? (
        <div className={`flex flex-wrap items-start justify-between gap-3 px-5 pt-4 ${flush ? "pb-3" : ""}`}>
          <div className="grid gap-0.5">
            <h2 className="text-[15px] leading-6 font-semibold">{title}</h2>
            {description ? <p className="max-w-xl text-[13px] text-muted">{description}</p> : null}
          </div>
          {actions}
        </div>
      ) : null}
      {children ? <div className={flush ? "" : "p-5"}>{children}</div> : null}
    </section>
  );
}

type Tone = "good" | "warn" | "danger" | "plain";
const tones: Record<Tone, string> = {
  good: "bg-good-soft text-good",
  warn: "bg-warn-soft text-warn",
  danger: "bg-danger-soft text-danger",
  plain: "bg-mist text-muted",
};

export function Badge({ tone = "plain", children }: { tone?: Tone; children: React.ReactNode }) {
  return <span className={`inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${tones[tone]}`}>{children}</span>;
}

const statuses: Record<string, [Tone, string]> = {
  published: ["good", "Published"],
  live: ["good", "Live"],
  open: ["good", "Open"],
  draft: ["plain", "Draft"],
  archived: ["plain", "Archived"],
  closed: ["plain", "Closed"],
  full: ["plain", "Full"],
};

export function StatusBadge({ status }: { status: string }) {
  const [tone, label] = statuses[status] ?? ["plain", status];
  return <Badge tone={tone}>{label}</Badge>;
}

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: { id: T; label: string; count?: number }[];
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <div className="flex w-fit max-w-full gap-1 overflow-x-auto rounded-lg bg-mist p-1">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          aria-pressed={value === tab.id}
          className={`flex min-h-8 shrink-0 items-center gap-1.5 rounded-md px-3 text-[13px] whitespace-nowrap ${value === tab.id ? "bg-paper font-medium text-ink shadow-xs" : "text-muted hover:text-ink"}`}
          onClick={() => onChange(tab.id)}
        >
          {tab.label}
          {tab.count === undefined ? null : <span className="text-xs text-muted tabular-nums">{tab.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function SearchBox({ value, onChange, label }: { value: string; onChange: (value: string) => void; label: string }) {
  return (
    <div className="relative w-full sm:w-72">
      <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted">
        <Icon name="search" />
      </span>
      <input type="search" aria-label={label} placeholder={label} className={`${controlClass} pl-9`} value={value} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

/** Tabs and search in one row above a list. */
export function Toolbar({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-wrap items-center justify-between gap-3">{children}</div>;
}

export function Empty({ icon, title, children, action }: { icon: IconName; title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="grid justify-items-center gap-3 px-6 py-14 text-center">
      <span className="grid size-11 place-items-center rounded-full bg-mist text-muted">
        <Icon name={icon} className="size-5" />
      </span>
      <div className="grid gap-1">
        <p className="font-medium">{title}</p>
        {children ? <p className="max-w-sm text-[13px] text-muted">{children}</p> : null}
      </div>
      {action}
    </div>
  );
}

/** Grey shapes where the page is about to be. */
export function Loading({ rows = 5 }: { rows?: number }) {
  return (
    <div role="status" className="grid gap-px overflow-hidden rounded-xl border border-line bg-paper">
      <span className="sr-only">Loading</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 px-5 py-4 motion-safe:animate-pulse">
          <span className="size-10 rounded-lg bg-mist" />
          <span className="grid flex-1 gap-2">
            <span className="h-3 w-1/3 rounded bg-mist" />
            <span className="h-3 w-1/2 rounded bg-mist/70" />
          </span>
        </div>
      ))}
    </div>
  );
}

export function Avatar({ name }: { name: string }) {
  const letters = name.trim().split(/\s+/).slice(0, 2).map((word) => [...word][0] ?? "").join("").toUpperCase();
  return (
    <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-mist text-xs font-semibold text-muted">
      {letters || "?"}
    </span>
  );
}

/** A picture, or a quiet placeholder when there is none or it does not load. */
export function Thumb({ src, className, icon = "image" }: { src?: string; className: string; icon?: IconName }) {
  const [broken, setBroken] = useState("");
  if (!src || broken === src) {
    return (
      <span className={`grid shrink-0 place-items-center bg-mist text-muted ${className}`}>
        <Icon name={icon} className="size-5" />
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      key={src}
      // A picture can fail before React listens for it.
      ref={(image) => {
        if (image?.complete && image.naturalWidth === 0 && image.currentSrc) setBroken(src);
      }}
      src={src}
      alt=""
      className={`shrink-0 bg-mist object-cover ${className}`}
      onError={() => setBroken(src)}
    />
  );
}

export function Switch({ checked, onChange, label, hint, disabled }: { checked: boolean; onChange: (on: boolean) => void; label: string; hint?: string; disabled?: boolean }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-6 py-1">
      <span className="grid gap-0.5">
        <span className="font-medium">{label}</span>
        {hint ? <span className="max-w-lg text-[13px] text-muted">{hint}</span> : null}
      </span>
      <span className="relative mt-0.5 h-6 w-10 shrink-0">
        <input type="checkbox" role="switch" className="peer absolute inset-0 z-10 size-full cursor-pointer opacity-0 disabled:cursor-not-allowed" checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} />
        <span className="absolute inset-0 rounded-full bg-[#8fa3a9] transition-colors peer-checked:bg-good peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-data peer-disabled:opacity-50" />
        <span className="absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow-sm transition-transform peer-checked:translate-x-4" />
      </span>
    </label>
  );
}

export function Modal({ title, wide, onClose, children }: { title: string; wide?: boolean; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    // Start in the first field. Without one, the browser starts on Close.
    dialog.querySelector<HTMLElement>("form input, form select, form textarea")?.focus();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === ref.current) ref.current?.close();
      }}
      className={`m-auto max-h-[88dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-2xl bg-paper p-0 text-ink shadow-2xl ${wide ? "max-w-3xl" : "max-w-md"}`}
    >
      <div className="grid gap-4 p-6">
        <div className="flex items-start justify-between gap-4">
          <h2 id={id} className="text-lg leading-7 font-semibold">
            {title}
          </h2>
          <button type="button" aria-label="Close" className="-mt-1 -mr-2 grid size-9 place-items-center rounded-lg text-muted hover:bg-mist" onClick={() => ref.current?.close()}>
            <Icon name="close" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

/** Turning something off always needs a reason. */
export function OffWithReason({
  label,
  title,
  effect,
  pending,
  onConfirm,
}: {
  label: string;
  title: string;
  effect: string;
  pending: boolean;
  onConfirm: (reason: string) => Promise<boolean>;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  return (
    <>
      <QuietButton type="button" onClick={() => setOpen(true)}>
        {label}
      </QuietButton>
      {open ? (
        <Modal title={title} onClose={() => setOpen(false)}>
          <form
            className="grid gap-4"
            onSubmit={async (event) => {
              event.preventDefault();
              await onConfirm(reason.trim());
              setOpen(false);
              setReason("");
            }}
          >
            <p className="text-muted">{effect}</p>
            <Field label="Reason">
              <input className={controlClass} value={reason} maxLength={200} onChange={(event) => setReason(event.target.value)} required />
            </Field>
            <div className="flex justify-end gap-2">
              <QuietButton type="button" onClick={() => setOpen(false)}>
                Cancel
              </QuietButton>
              <DangerButton type="submit" disabled={pending || !reason.trim()}>
                {label}
              </DangerButton>
            </div>
          </form>
        </Modal>
      ) : null}
    </>
  );
}

/** Asks once before something that cannot be taken back. */
export function ConfirmButton({
  label,
  title,
  effect,
  tone = "danger",
  disabled,
  onConfirm,
}: {
  label: string;
  title: string;
  effect: string;
  tone?: "danger" | "primary";
  disabled?: boolean;
  onConfirm: () => unknown;
}) {
  const [open, setOpen] = useState(false);
  const Act = tone === "danger" ? DangerButton : PrimaryButton;
  return (
    <>
      <Act type="button" disabled={disabled} onClick={() => setOpen(true)}>
        {label}
      </Act>
      {open ? (
        <Modal title={title} onClose={() => setOpen(false)}>
          <p className="text-muted">{effect}</p>
          <div className="flex justify-end gap-2">
            <QuietButton type="button" onClick={() => setOpen(false)}>
              Cancel
            </QuietButton>
            <Act
              type="button"
              onClick={() => {
                setOpen(false);
                onConfirm();
              }}
            >
              {label}
            </Act>
          </div>
        </Modal>
      ) : null}
    </>
  );
}

/** Keeps the save button in reach on long forms. */
export function SaveBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-1 flex flex-wrap items-center justify-end gap-2 border-t border-line bg-canvas/95 px-1 py-3 backdrop-blur-sm">{children}</div>
  );
}

/** Bars for a few named amounts. Every bar has its number beside it. */
export function BarList({ rows }: { rows: { name: string; count: number }[] }) {
  const most = Math.max(1, ...rows.map((row) => row.count));
  return (
    <ul className="grid gap-3">
      {rows.map((row) => (
        <li key={row.name} className="grid gap-1">
          <span className="flex justify-between gap-3 text-[13px]">
            <span className="truncate">{row.name}</span>
            <span className="font-medium tabular-nums">{row.count.toLocaleString("en-IN")}</span>
          </span>
          <span className="h-1.5 rounded-full bg-mist">
            <span className="block h-full rounded-full bg-data" style={{ width: `${(row.count / most) * 100}%` }} />
          </span>
        </li>
      ))}
    </ul>
  );
}
