"use client";

import { useState } from "react";

import { Field, Notice, PrimaryButton, controlClass } from "@/components/fields";
import { Card, SaveBar, Thumb } from "@/components/page-parts";
import { rupees } from "@/lib/format";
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
    <form className="grid gap-4" onSubmit={submit}>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="grid min-w-0 gap-4">
          <Card title="What it is">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Title" wide>
                <input
                  className={controlClass}
                  value={draft.title ?? ""}
                  onChange={(event) => patch({ title: event.target.value })}
                  maxLength={120}
                  required
                />
              </Field>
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
              <Field label="Partner" hint="Shown on the card">
                <input
                  className={controlClass}
                  value={draft.partnerName ?? ""}
                  onChange={(event) => patch({ partnerName: event.target.value })}
                  placeholder="Booking.com, GetYourGuide, Klook"
                  maxLength={60}
                />
              </Field>
              <Field label="Short line" hint="Optional" wide>
                <input
                  className={controlClass}
                  value={draft.summary ?? ""}
                  onChange={(event) => patch({ summary: event.target.value })}
                  maxLength={200}
                />
              </Field>
              <Field label="Picture link" hint="A 4:3 picture works best" wide>
                <input
                  className={controlClass}
                  value={draft.imageUrl ?? ""}
                  onChange={(event) => patch({ imageUrl: event.target.value })}
                  placeholder="https://..."
                />
              </Field>
              <Field label="Tags" hint="Put a comma between them" wide>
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
          </Card>
          <Card title="Partner link">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Affiliate link" hint="Your tracked link on the partner’s site" wide>
                <input
                  className={controlClass}
                  value={draft.affiliateUrl ?? ""}
                  onChange={(event) => patch({ affiliateUrl: event.target.value })}
                  placeholder="https://www.booking.com/hotel/...?aid=YOUR_ID"
                  required
                />
              </Field>
              <Field label="Tracking parameter" hint="We add our click id under this name. Booking.com uses label." wide>
                <input
                  className={controlClass}
                  value={draft.subIdParam ?? ""}
                  onChange={(event) => patch({ subIdParam: event.target.value })}
                  placeholder="sub_id (Booking.com uses label)"
                  maxLength={30}
                />
              </Field>
            </div>
          </Card>
          <Card title="Where" description="Right-click the place in Google Maps to copy its latitude and longitude.">
            <div className="grid gap-4 sm:grid-cols-2">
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
              <Field label="Latitude">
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
          </Card>
          <Card title="Price and rating" description="Only use figures from the partner’s own page.">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="From price in rupees" hint="0 hides it">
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
              <Field label="Rating" hint="0 to 5">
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
          </Card>
        </div>
        <div className="grid gap-4 lg:sticky lg:top-6">
          <Preview listing={draft} />
          <Card title="Showing">
            <div className="grid gap-4 sm:grid-cols-1">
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
              <Field label="Priority" hint="Higher comes first among close matches">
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
      </div>
      <Notice error={error} saved={saved ? "Saved the listing" : ""} />
      <SaveBar>
        <PrimaryButton type="submit" disabled={busy}>
          {busy ? "Saving" : submitLabel}
        </PrimaryButton>
      </SaveBar>
    </form>
  );
}

/** Roughly the card travellers see. */
function Preview({ listing }: { listing: Partial<Listing> }) {
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-paper">
      <Thumb src={listing.imageUrl} icon="bed" className="aspect-[4/3] w-full" />
      <div className="grid gap-0.5 p-4">
        <span className="line-clamp-2 font-semibold">{listing.title || "Title"}</span>
        <span className="text-[13px] text-muted">
          {listing.city || "City"}, on {listing.partnerName || "partner"}
        </span>
        {listing.priceInr ? (
          <span className="text-[13px]">
            From {rupees(listing.priceInr)} a {listing.priceUnit}
          </span>
        ) : null}
      </div>
    </div>
  );
}
