"use client";

import { useState } from "react";

import { Field, Notice, PrimaryButton, controlClass } from "@/components/fields";
import { Card, SaveBar } from "@/components/page-parts";
import type { HueAd } from "@/lib/types";

const emptyAd = (): Partial<HueAd> => ({
  partnerName: "",
  partnerAvatarUrl: "",
  category: "Partner",
  headline: "",
  body: "",
  imageUrl: "",
  videoUrl: "",
  ctaLabel: "Learn more",
  ctaUrl: "",
  status: "draft",
  priority: 0,
});

export function HueAdForm({
  initial,
  onSave,
  submitLabel = "Save ad",
}: {
  initial?: Partial<HueAd>;
  onSave: (body: Partial<HueAd>) => Promise<void>;
  submitLabel?: string;
}) {
  const [draft, setDraft] = useState<Partial<HueAd>>({ ...emptyAd(), ...initial });
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  function patch(partial: Partial<HueAd>) {
    setSaved(false);
    setDraft((prev) => ({ ...prev, ...partial }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await onSave(draft);
      setSaved(true);
    } catch (caught: unknown) {
      setError(caught instanceof Error ? caught.message : "Could not save");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="grid gap-4" onSubmit={submit}>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
        <div className="grid min-w-0 gap-4">
          <Card title="Message">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Partner name">
                <input
                  className={controlClass}
                  value={draft.partnerName ?? ""}
                  onChange={(event) => patch({ partnerName: event.target.value })}
                  maxLength={80}
                  required
                />
              </Field>
              <Field label="Category">
                <input
                  className={controlClass}
                  value={draft.category ?? ""}
                  onChange={(event) => patch({ category: event.target.value })}
                  placeholder="Stay, Food, Gear"
                  maxLength={40}
                />
              </Field>
              <Field label="Headline" wide>
                <input
                  className={controlClass}
                  value={draft.headline ?? ""}
                  onChange={(event) => patch({ headline: event.target.value })}
                  maxLength={120}
                  required
                />
              </Field>
              <Field label="Text" hint="Optional" wide>
                <textarea
                  className={controlClass}
                  rows={3}
                  value={draft.body ?? ""}
                  onChange={(event) => patch({ body: event.target.value })}
                  maxLength={240}
                />
              </Field>
            </div>
          </Card>
          <Card title="Pictures">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Picture link" hint="A tall 9:16 picture works best" wide>
                <input
                  className={controlClass}
                  value={draft.imageUrl ?? ""}
                  onChange={(event) => patch({ imageUrl: event.target.value })}
                  placeholder="https://images.unsplash.com/..."
                />
              </Field>
              <Field label="Video link" hint="Optional. It loops, and the picture shows while it loads." wide>
                <input
                  className={controlClass}
                  value={draft.videoUrl ?? ""}
                  onChange={(event) => patch({ videoUrl: event.target.value })}
                  placeholder="https://.../clip.mp4"
                />
              </Field>
              <Field label="Partner logo link" hint="Optional" wide>
                <input
                  className={controlClass}
                  value={draft.partnerAvatarUrl ?? ""}
                  onChange={(event) => patch({ partnerAvatarUrl: event.target.value })}
                />
              </Field>
            </div>
          </Card>
          <Card title="Button">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Words on it">
                <input
                  className={controlClass}
                  value={draft.ctaLabel ?? ""}
                  onChange={(event) => patch({ ctaLabel: event.target.value })}
                  maxLength={30}
                />
              </Field>
              <Field label="Opens" hint="A full link, or a page such as /login">
                <input
                  className={controlClass}
                  value={draft.ctaUrl ?? ""}
                  onChange={(event) => patch({ ctaUrl: event.target.value })}
                  required
                />
              </Field>
            </div>
          </Card>
          <Card title="Showing">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Status">
                <select
                  className={controlClass}
                  value={draft.status ?? "draft"}
                  onChange={(event) => patch({ status: event.target.value as HueAd["status"] })}
                >
                  <option value="draft">Draft (hidden)</option>
                  <option value="published">Published (live in Hues)</option>
                  <option value="archived">Archived (hidden)</option>
                </select>
              </Field>
              <Field label="Priority" hint="Higher shows first">
                <input
                  type="number"
                  className={controlClass}
                  value={draft.priority ?? 0}
                  onChange={(event) => patch({ priority: Math.round(Number(event.target.value)) })}
                />
              </Field>
            </div>
          </Card>
        </div>
        <Preview ad={draft} />
      </div>
      <Notice error={error} saved={saved ? "Saved the ad" : ""} />
      <SaveBar>
        <PrimaryButton type="submit" disabled={busy}>
          {busy ? "Saving" : submitLabel}
        </PrimaryButton>
      </SaveBar>
    </form>
  );
}

/** Rough 9:16 preview of how the slide looks in Hues. */
function Preview({ ad }: { ad: Partial<HueAd> }) {
  return (
    <div className="mx-auto grid w-full max-w-[260px] content-start gap-2 lg:sticky lg:top-6">
      <p className="text-[13px] font-medium">Preview</p>
      <div className="relative aspect-[9/16] w-full overflow-hidden rounded-2xl bg-ink text-white">
        {ad.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={ad.imageUrl} alt="" className="absolute inset-0 size-full object-cover" />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
        <div className="absolute inset-x-3 bottom-3 grid gap-1">
          <p className="text-sm font-medium">{ad.partnerName || "Partner"}</p>
          <p className="text-[11px] text-white/75">{ad.category || "Partner"} · Sponsored</p>
          <p className="text-xs leading-4">{ad.headline || "Headline"}</p>
          <span className="mt-1 w-fit rounded-full bg-red px-3 py-1 text-xs">
            {ad.ctaLabel || "Learn more"}
          </span>
        </div>
      </div>
    </div>
  );
}
