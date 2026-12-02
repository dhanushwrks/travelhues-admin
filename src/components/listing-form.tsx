"use client";

import { useState } from "react";

import { Field, PrimaryButton, controlClass } from "@/components/fields";
import type { Listing } from "@/lib/types";

const emptyListing = (): Partial<Listing> => ({
  kind: "stay",
  title: "",
  summary: "",
  imageUrl: "",
  partnerName: "Booking.com",
  city: "",
  country: "TH",
  priceInr: 0,
  priceUnit: "night",
  rating: 0,
  reviewCount: 0,
  tags: [],
  affiliateUrl: "",
  subIdParam: "sub_id",
  status: "draft",
  priority: 0,
});

export function ListingForm({
  initial,
  onSave,
  submitLabel = "Save listing",
}: {
  initial?: Partial<Listing>;
  onSave: (body: Partial<Listing>) => Promise<void>;
  submitLabel?: string;
}) {
  const [draft, setDraft] = useState<Partial<Listing>>({ ...emptyListing(), ...initial });
  // Coordinates and tags are typed as text so half-typed values are not mangled.
  const [lat, setLat] = useState(initial?.lat != null ? String(initial.lat) : "");
  const [lng, setLng] = useState(initial?.lng != null ? String(initial.lng) : "");
  const [tags, setTags] = useState((initial?.tags ?? []).join(", "));
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  function patch(partial: Partial<Listing>) {
    setSaved(false);
    setDraft((prev) => ({ ...prev, ...partial }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const parsedLat = Number(lat);
    const parsedLng = Number(lng);
    if (!lat.trim() || !lng.trim() || !Number.isFinite(parsedLat) || !Number.isFinite(parsedLng)) {
      setError("Latitude and longitude are required numbers");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await onSave({
        ...draft,
        lat: parsedLat,
        lng: parsedLng,
        tags: tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
      });
      setSaved(true);
    } catch (caught: unknown) {
      setError(caught instanceof Error ? caught.message : "Could not save");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="grid max-w-2xl gap-4" onSubmit={submit}>
      {error ? <p className="text-sm text-red">{error}</p> : null}
      {saved ? <p className="text-sm">Saved</p> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Kind">
          <select
            className={controlClass}
            value={draft.kind ?? "stay"}
            onChange={(event) => {
              const kind = event.target.value as Listing["kind"];
              patch({ kind, priceUnit: kind === "stay" ? "night" : "person" });
            }}
          >
            <option value="stay">Stay</option>
            <option value="activity">Activity</option>
          </select>
        </Field>
        <Field label="Partner (shown on the card)">
          <input
            className={controlClass}
            value={draft.partnerName ?? ""}
            onChange={(event) => patch({ partnerName: event.target.value })}
            placeholder="Booking.com, GetYourGuide, Klook"
            maxLength={60}
          />
        </Field>
      </div>
      <Field label="Title">
        <input
          className={controlClass}
          value={draft.title ?? ""}
          onChange={(event) => patch({ title: event.target.value })}
          maxLength={120}
          required
        />
      </Field>
      <Field label="Short line (optional)">
        <input
          className={controlClass}
          value={draft.summary ?? ""}
          onChange={(event) => patch({ summary: event.target.value })}
          maxLength={200}
        />
      </Field>
      <Field label="Image URL (4:3 works best)">
        <input
          className={controlClass}
          value={draft.imageUrl ?? ""}
          onChange={(event) => patch({ imageUrl: event.target.value })}
          placeholder="https://..."
        />
      </Field>
      <Field label="Affiliate link (your tracked link on the partner site)">
        <input
          className={controlClass}
          value={draft.affiliateUrl ?? ""}
          onChange={(event) => patch({ affiliateUrl: event.target.value })}
          placeholder="https://www.booking.com/hotel/...?aid=YOUR_ID"
          required
        />
      </Field>
      <Field label="Tracking parameter (we add our click id under this name)">
        <input
          className={controlClass}
          value={draft.subIdParam ?? ""}
          onChange={(event) => patch({ subIdParam: event.target.value })}
          placeholder="sub_id (Booking.com uses label)"
          maxLength={30}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="City">
          <input
            className={controlClass}
            value={draft.city ?? ""}
            onChange={(event) => patch({ city: event.target.value })}
            maxLength={80}
          />
        </Field>
        <Field label="Country code">
          <input
            className={controlClass}
            value={draft.country ?? ""}
            onChange={(event) => patch({ country: event.target.value.toUpperCase() })}
            maxLength={2}
          />
        </Field>
        <Field label="Tags (comma separated)">
          <input
            className={controlClass}
            value={tags}
            onChange={(event) => {
              setSaved(false);
              setTags(event.target.value);
            }}
            placeholder="Hotel, Beach, Food"
          />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Latitude (right-click the place in Google Maps to copy)">
          <input
            className={controlClass}
            inputMode="decimal"
            value={lat}
            onChange={(event) => {
              setSaved(false);
              setLat(event.target.value);
            }}
            required
          />
        </Field>
        <Field label="Longitude">
          <input
            className={controlClass}
            inputMode="decimal"
            value={lng}
            onChange={(event) => {
              setSaved(false);
              setLng(event.target.value);
            }}
            required
          />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-4">
        <Field label="From price (INR, 0 hides it)">
          <input
            type="number"
            min={0}
            className={controlClass}
            value={draft.priceInr ?? 0}
            onChange={(event) => patch({ priceInr: Math.round(Number(event.target.value)) })}
          />
        </Field>
        <Field label="Per">
          <select
            className={controlClass}
            value={draft.priceUnit ?? "night"}
            onChange={(event) => patch({ priceUnit: event.target.value as Listing["priceUnit"] })}
          >
            <option value="night">night</option>
            <option value="person">person</option>
          </select>
        </Field>
        <Field label="Rating (0 to 5)">
          <input
            type="number"
            min={0}
            max={5}
            step={0.1}
            className={controlClass}
            value={draft.rating ?? 0}
            onChange={(event) => patch({ rating: Number(event.target.value) })}
          />
        </Field>
        <Field label="Reviews">
          <input
            type="number"
            min={0}
            className={controlClass}
            value={draft.reviewCount ?? 0}
            onChange={(event) => patch({ reviewCount: Math.round(Number(event.target.value)) })}
          />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Status">
          <select
            className={controlClass}
            value={draft.status ?? "draft"}
            onChange={(event) => patch({ status: event.target.value as Listing["status"] })}
          >
            <option value="draft">Draft (hidden)</option>
            <option value="published">Published (shown to travellers)</option>
            <option value="archived">Archived (hidden)</option>
          </select>
        </Field>
        <Field label="Priority (higher is promoted among close matches)">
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
    </form>
  );
}
