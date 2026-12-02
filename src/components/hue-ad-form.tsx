"use client";

import { useState } from "react";

import { Field, PrimaryButton, controlClass } from "@/components/fields";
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
    <form className="grid gap-6 md:grid-cols-[minmax(0,1fr)_220px]" onSubmit={submit}>
      <div className="grid gap-4">
        {error ? <p className="text-sm text-red">{error}</p> : null}
        {saved ? <p className="text-sm">Saved</p> : null}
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
        </div>
        <Field label="Headline">
          <input
            className={controlClass}
            value={draft.headline ?? ""}
            onChange={(event) => patch({ headline: event.target.value })}
            maxLength={120}
            required
          />
        </Field>
        <Field label="Body (optional)">
          <textarea
            className={controlClass}
            rows={3}
            value={draft.body ?? ""}
            onChange={(event) => patch({ body: event.target.value })}
            maxLength={240}
          />
        </Field>
        <Field label="Image URL (9:16 works best)">
          <input
            className={controlClass}
            value={draft.imageUrl ?? ""}
            onChange={(event) => patch({ imageUrl: event.target.value })}
            placeholder="https://images.unsplash.com/..."
          />
        </Field>
        <Field label="Video URL (optional, loops; the image is its poster)">
          <input
            className={controlClass}
            value={draft.videoUrl ?? ""}
            onChange={(event) => patch({ videoUrl: event.target.value })}
            placeholder="https://.../clip.mp4"
          />
        </Field>
        <Field label="Partner logo URL (optional)">
          <input
            className={controlClass}
            value={draft.partnerAvatarUrl ?? ""}
            onChange={(event) => patch({ partnerAvatarUrl: event.target.value })}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Button label">
            <input
              className={controlClass}
              value={draft.ctaLabel ?? ""}
              onChange={(event) => patch({ ctaLabel: event.target.value })}
              maxLength={30}
            />
          </Field>
          <Field label="Button link (https://... or /login)">
            <input
              className={controlClass}
              value={draft.ctaUrl ?? ""}
              onChange={(event) => patch({ ctaUrl: event.target.value })}
              required
            />
          </Field>
        </div>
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
          <Field label="Priority (higher shows first)">
            <input
              type="number"
              className={controlClass}
              value={draft.priority ?? 0}
              onChange={(event) => patch({ priority: Math.round(Number(event.target.value)) })}
            />
          </Field>
        </div>
        <div>
          <PrimaryButton type="submit" disabled={busy}>
            {busy ? "Saving" : submitLabel}
          </PrimaryButton>
        </div>
      </div>
      <Preview ad={draft} />
    </form>
  );
}

/** Rough 9:16 preview of how the slide looks in Hues. */
function Preview({ ad }: { ad: Partial<HueAd> }) {
  return (
    <div className="grid content-start gap-2">
      <p className="text-sm">Preview</p>
      <div className="relative aspect-[9/16] w-full overflow-hidden bg-ink text-white">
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
