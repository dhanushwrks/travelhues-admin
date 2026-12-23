"use client";

import { useEffect, useState } from "react";

import { Field, Notice, PrimaryButton, controlClass } from "@/components/fields";
import { Card, SaveBar } from "@/components/page-parts";
import { adminApi } from "@/lib/api";
import { flightDealOrigins, type FlightDeal, type Story } from "@/lib/types";

const emptyDeal = (): Partial<FlightDeal> => ({
  originIata: "BLR",
  destinationIata: "",
  destinationCity: "",
  destinationCountry: "TH",
  departureDate: "",
  returnDate: "",
  priceInr: 9999,
  affiliateUrl: "",
  affiliatePartner: "",
  headline: "",
  subtitle: "",
  badge: "Deal",
  storyCreatorUsername: "",
  storySlug: "",
  featuredItinerarySlug: "",
  featuredSpotIds: [],
  status: "draft",
  validUntil: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
  priority: 0,
  externalId: "",
});

export function FlightDealForm({
  initial,
  onSave,
  submitLabel = "Save deal",
}: {
  initial?: Partial<FlightDeal>;
  onSave: (body: Partial<FlightDeal>) => Promise<void>;
  submitLabel?: string;
}) {
  const [draft, setDraft] = useState<Partial<FlightDeal>>({ ...emptyDeal(), ...initial });
  const [stories, setStories] = useState<Story[]>([]);
  const [loadedStory, setLoadedStory] = useState<Story | null>(null);
  const linkedStory = loadedStory && loadedStory.slug === draft.storySlug ? loadedStory : null;
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    adminApi
      .stories()
      .then(setStories)
      .catch(() => setStories([]));
  }, []);

  useEffect(() => {
    if (!draft.storySlug) return;
    let active = true;
    adminApi
      .story(draft.storySlug)
      .then((next) => {
        if (active) setLoadedStory(next);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [draft.storySlug]);

  function patch(partial: Partial<FlightDeal>) {
    setSaved(false);
    setDraft((prev) => ({ ...prev, ...partial }));
  }

  function pickStory(slug: string) {
    const story = stories.find((item) => item.slug === slug);
    if (!story) return;
    patch({
      storySlug: story.slug,
      featuredItinerarySlug: "",
      featuredSpotIds: [],
      storyCreatorUsername: story.creator.username,
      destinationCity: story.destination.name,
      destinationCountry: story.destination.country,
    });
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
    <form className="grid max-w-4xl gap-4" onSubmit={submit}>
      <Card title="Flight">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="From">
            <select
              className={controlClass}
              value={draft.originIata ?? "BLR"}
              onChange={(event) => patch({ originIata: event.target.value })}
            >
              {flightDealOrigins.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
          </Field>
          <Field label="To (airport code)" hint="Three letters, such as BKK">
            <input
              className={controlClass}
              value={draft.destinationIata ?? ""}
              onChange={(event) => patch({ destinationIata: event.target.value.toUpperCase() })}
              required
              maxLength={3}
            />
          </Field>
          <Field label="Destination city">
            <input
              className={controlClass}
              value={draft.destinationCity ?? ""}
              onChange={(event) => patch({ destinationCity: event.target.value })}
              required
            />
          </Field>
          <Field label="Country code" hint="Two letters, such as TH">
            <input
              className={controlClass}
              value={draft.destinationCountry ?? ""}
              onChange={(event) => patch({ destinationCountry: event.target.value.toUpperCase() })}
              required
              maxLength={2}
            />
          </Field>
          <Field label="Leaves">
            <input
              type="date"
              className={controlClass}
              value={draft.departureDate ?? ""}
              onChange={(event) => patch({ departureDate: event.target.value })}
              required
            />
          </Field>
          <Field label="Comes back" hint="Optional">
            <input
              type="date"
              className={controlClass}
              value={draft.returnDate ?? ""}
              onChange={(event) => patch({ returnDate: event.target.value })}
            />
          </Field>
        </div>
      </Card>
      <Card title="Fare">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Price in rupees">
            <input
              type="number"
              className={controlClass}
              value={draft.priceInr ?? 0}
              onChange={(event) => patch({ priceInr: Number(event.target.value) })}
              required
              min={0}
            />
          </Field>
          <Field label="Valid until">
            <input
              type="datetime-local"
              className={controlClass}
              value={toLocalInput(draft.validUntil)}
              onChange={(event) => patch({ validUntil: fromLocalInput(event.target.value) })}
              required
            />
          </Field>
          <Field label="Affiliate link" wide>
            <input
              className={controlClass}
              value={draft.affiliateUrl ?? ""}
              onChange={(event) => patch({ affiliateUrl: event.target.value })}
              required
              type="url"
            />
          </Field>
        </div>
      </Card>
      <Card title="Story" description="Travellers open this story from the deal.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Linked story" wide>
            <select
              className={controlClass}
              value={draft.storySlug ?? ""}
              onChange={(event) => pickStory(event.target.value)}
            >
              <option value="">Choose a story</option>
              {stories.map((story) => (
                <option key={story.slug} value={story.slug}>
                  {story.title} (@{story.creator.username})
                </option>
              ))}
            </select>
          </Field>
          {linkedStory ? (
            <>
              <Field label="Featured itinerary" wide>
                <select
                  className={controlClass}
                  value={draft.featuredItinerarySlug ?? ""}
                  onChange={(event) => patch({ featuredItinerarySlug: event.target.value })}
                >
                  <option value="">None</option>
                  {linkedStory.itineraries.map((item) => (
                    <option key={item.slug} value={item.slug}>
                      {item.title}
                    </option>
                  ))}
                </select>
              </Field>
              <fieldset className="grid gap-2 sm:col-span-full">
                <legend className="pb-1.5 text-[13px] font-medium">Featured spots</legend>
                <div className="grid max-h-56 gap-1 overflow-y-auto rounded-lg border border-line p-2 sm:grid-cols-2">
                  {linkedStory.spots.map((spot) => {
                    const picked = draft.featuredSpotIds ?? [];
                    const on = picked.includes(spot.id);
                    return (
                      <label key={spot.id} className="flex min-h-9 items-center gap-2.5 rounded-md px-2 hover:bg-canvas">
                        <input
                          type="checkbox"
                          className="size-4 accent-ink"
                          checked={on}
                          onChange={() => patch({ featuredSpotIds: on ? picked.filter((id) => id !== spot.id) : [...picked, spot.id] })}
                        />
                        {spot.title}
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            </>
          ) : null}
        </div>
      </Card>
      <Card title="Showing">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Headline" hint="Without one we write the route">
            <input
              className={controlClass}
              value={draft.headline ?? ""}
              onChange={(event) => patch({ headline: event.target.value })}
              placeholder="BLR → BKK from ₹12,999"
            />
          </Field>
          <Field label="Status">
            <select
              className={controlClass}
              value={draft.status ?? "draft"}
              onChange={(event) =>
                patch({ status: event.target.value as FlightDeal["status"] })
              }
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </select>
          </Field>
        </div>
      </Card>
      <Notice error={error} saved={saved ? "Saved the deal" : ""} />
      <SaveBar>
        <PrimaryButton type="submit" disabled={busy}>
          {busy ? "Saving" : submitLabel}
        </PrimaryButton>
      </SaveBar>
    </form>
  );
}

function toLocalInput(iso?: string) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function fromLocalInput(value: string) {
  if (!value) return new Date().toISOString();
  return new Date(value).toISOString();
}
