"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import {
  Field,
  Notice,
  PrimaryButton,
  QuietButton,
  buttonClass,
  controlClass,
} from "@/components/fields";
import { Icon } from "@/components/icon";
import { Card, ConfirmButton, Empty, Loading, Modal, PageHead, SaveBar, Tabs, Thumb } from "@/components/page-parts";
import { count, countryName } from "@/lib/format";
import { adminApi } from "@/lib/api";
import { spotTypes, type Spot, type SpotCatalogItem, type Story, type StoryDraft } from "@/lib/types";

const emptyDraft = (): StoryDraft => ({
  slug: "",
  title: "",
  summary: "",
  coverUrl: "",
  destination: { name: "", country: "", lat: 13.75, lng: 100.5 },
  creator: { username: "", displayName: "", bio: "", avatarUrl: "" },
});

const emptySpot = (): Spot => ({
  id: "",
  type: "sightseeing",
  title: "",
  description: "",
  images: [],
  lat: 13.75,
  lng: 100.5,
  address: "",
  avgMinutes: 60,
  avgCostThb: 0,
  tags: [],
});

export function StoryDesk({ slug }: { slug?: string }) {
  const router = useRouter();
  const creating = !slug;
  const [draft, setDraft] = useState<StoryDraft>(emptyDraft);
  const [story, setStory] = useState<Story | null>(null);
  const [spot, setSpot] = useState<Spot | null>(null);
  const [spotCreating, setSpotCreating] = useState(false);
  const [tab, setTab] = useState<"details" | "spots" | "itineraries">("details");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [pending, setPending] = useState(false);
  const [open, setOpen] = useState<string[]>([]);
  const [catalog, setCatalog] = useState<SpotCatalogItem[]>(
    spotTypes.map((type) => ({ slug: type, label: type, kinds: [] })),
  );

  useEffect(() => {
    let active = true;
    adminApi
      .spotCatalog()
      .then((next) => {
        if (active && next.length > 0) setCatalog(next);
      })
      .catch(() => undefined);
    adminApi
      .settings()
      .then((settings) => {
        if (active) setOpen(settings.app.enabledCountries);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    adminApi
      .story(slug)
      .then((next) => {
        if (!active) return;
        setStory(next);
        setDraft(toDraft(next));
      })
      .catch((caught: unknown) => {
        if (active) setError(caught instanceof Error ? caught.message : "Could not load the story");
      });
    return () => {
      active = false;
    };
  }, [slug]);

  function note(message: string) {
    setError("");
    setSaved(message);
  }

  async function saveStory(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    setSaved("");
    try {
      if (creating) {
        const created = await adminApi.createStory(draft);
        router.push(`/stories/${created.slug}`);
        return;
      }
      const updated = await adminApi.updateStory(slug, draft);
      setStory(updated);
      setDraft(toDraft(updated));
      note("Saved the story");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save the story");
    } finally {
      setPending(false);
    }
  }

  async function removeStory() {
    if (!slug) return;
    setPending(true);
    try {
      await adminApi.deleteStory(slug);
      router.push("/stories");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not delete the story");
      setPending(false);
    }
  }

  async function saveSpot(event: React.FormEvent) {
    event.preventDefault();
    if (!slug || !spot) return;
    setPending(true);
    setError("");
    setSaved("");
    try {
      const next = spotCreating
        ? await adminApi.createSpot(slug, normalizeSpot(spot))
        : await adminApi.updateSpot(slug, spot.id, normalizeSpot(spot));
      setStory((current) => {
        if (!current) return current;
        const spots = spotCreating
          ? [...current.spots, next]
          : current.spots.map((item) => (item.id === next.id ? next : item));
        return { ...current, spots };
      });
      setSpot(null);
      setSpotCreating(false);
      note("Saved the spot");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save the spot");
    } finally {
      setPending(false);
    }
  }

  async function removeSpot(spotId: string) {
    if (!slug) return;
    setPending(true);
    setError("");
    try {
      await adminApi.deleteSpot(slug, spotId);
      setStory((current) =>
        current
          ? { ...current, spots: current.spots.filter((item) => item.id !== spotId) }
          : current,
      );
      setSpot(null);
      note("Deleted the spot");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not delete the spot");
    } finally {
      setPending(false);
    }
  }

  const place = draft.destination;
  const missing = !story && !creating;

  return (
    <div className="grid gap-5">
      <PageHead
        back={{ href: "/stories", label: "Stories" }}
        title={creating ? "New story" : draft.title || "Story"}
        actions={
          creating || missing ? null : (
            <ConfirmButton label="Delete story" title={`Delete ${draft.title}?`} effect="Its spots and itineraries go with it. This cannot be undone." disabled={pending} onConfirm={removeStory} />
          )
        }
      >
        {creating ? "Add the story first. Spots and itineraries come after." : `${place.name}, ${countryName(place.country)}`}
      </PageHead>
      <Notice error={error} saved={saved} />
      {missing && !error ? <Loading /> : null}
      {creating || story ? (
        <Tabs
          tabs={creating ? [{ id: "details", label: "Details" }] : [
            { id: "details", label: "Details" },
            { id: "spots", label: "Spots", count: story?.spots.length },
            { id: "itineraries", label: "Itineraries", count: story?.itineraries.length },
          ]}
          value={tab}
          onChange={setTab}
        />
      ) : null}
      {tab === "details" && (creating || story) ? (
        <form onSubmit={saveStory} className="grid gap-4">
          <Thumb src={draft.coverUrl} className="h-48 w-full rounded-xl" />
          <Card title="Story">
            <div className="grid gap-4 sm:grid-cols-2">
              {creating ? (
                <Field label="Address" hint="The end of the page’s link, such as slow-bangkok">
                              <input
                                className={controlClass}
                                value={draft.slug}
                                onChange={(event) => setDraft({ ...draft, slug: event.target.value })}
                                required
                              />
                            </Field>
              ) : null}
              <Field label="Title" wide>
                <input
                  className={controlClass}
                  value={draft.title}
                  onChange={(event) => setDraft({ ...draft, title: event.target.value })}
                  required
                />
              </Field>
              <Field label="Cover picture link" wide>
                <input
                  className={controlClass}
                  value={draft.coverUrl}
                  onChange={(event) => setDraft({ ...draft, coverUrl: event.target.value })}
                  required
                />
              </Field>
              <Field label="Summary" wide>
                <textarea
                  className={`${controlClass} min-h-24`}
                  value={draft.summary}
                  onChange={(event) => setDraft({ ...draft, summary: event.target.value })}
                  required
                />
              </Field>
            </div>
          </Card>
          <Card title="Place">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Destination">
                <input
                  className={controlClass}
                  value={draft.destination.name}
                  onChange={(event) =>
                    setDraft({
                      ...draft,
                      destination: { ...draft.destination, name: event.target.value },
                    })
                  }
                  required
                />
              </Field>
              <Field label="Country" hint="Only countries that are open on the Countries page">
                <select
                  className={controlClass}
                  value={draft.destination.country}
                  onChange={(event) =>
                    setDraft({
                      ...draft,
                      destination: { ...draft.destination, country: event.target.value },
                    })
                  }
                  required
                >
                  <option value="">Choose a country</option>
                  {[...new Set([draft.destination.country, ...open])].filter(Boolean).map((code) => (
                    <option key={code} value={code}>
                      {countryName(code)}
                    </option>
                  ))}
                </select>
              </Field>
              <NumberField
                label="Latitude"
                value={draft.destination.lat}
                onChange={(lat) =>
                  setDraft({ ...draft, destination: { ...draft.destination, lat } })
                }
              />
              <NumberField
                label="Longitude"
                value={draft.destination.lng}
                onChange={(lng) =>
                  setDraft({ ...draft, destination: { ...draft.destination, lng } })
                }
              />
            </div>
          </Card>
          <Card title="Creator">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Username">
                <input
                  className={controlClass}
                  value={draft.creator.username}
                  onChange={(event) =>
                    setDraft({
                      ...draft,
                      creator: { ...draft.creator, username: event.target.value },
                    })
                  }
                  required
                />
              </Field>
              <Field label="Display name">
                <input
                  className={controlClass}
                  value={draft.creator.displayName}
                  onChange={(event) =>
                    setDraft({
                      ...draft,
                      creator: { ...draft.creator, displayName: event.target.value },
                    })
                  }
                  required
                />
              </Field>
              <Field label="Profile picture link" wide>
                <input
                  className={controlClass}
                  value={draft.creator.avatarUrl}
                  onChange={(event) =>
                    setDraft({
                      ...draft,
                      creator: { ...draft.creator, avatarUrl: event.target.value },
                    })
                  }
                  required
                />
              </Field>
              <Field label="About them" wide>
                <textarea
                  className={`${controlClass} min-h-24`}
                  value={draft.creator.bio}
                  onChange={(event) =>
                    setDraft({
                      ...draft,
                      creator: { ...draft.creator, bio: event.target.value },
                    })
                  }
                  required
                />
              </Field>
            </div>
          </Card>
          <SaveBar>
            <PrimaryButton type="submit" disabled={pending}>
              {creating ? "Create story" : "Save story"}
            </PrimaryButton>
          </SaveBar>
        </form>
      ) : null}

      {story && tab === "spots" ? (
        <Card
          flush
          title="Spots"
          actions={
            <QuietButton
              type="button"
              onClick={() => {
                setSpotCreating(true);
                setSpot(emptySpot());
              }}
            >
              <Icon name="plus" />
              Add a spot
            </QuietButton>
          }
        >
          {story.spots.length === 0 ? (
            <Empty icon="route" title="No spots yet">
              Add the places this story visits, then build itineraries from them.
            </Empty>
          ) : null}
          <ul className="divide-y divide-line border-t border-line empty:hidden">
            {story.spots.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className="flex w-full items-center gap-4 px-5 py-3 text-left hover:bg-canvas"
                  onClick={() => {
                    setSpotCreating(false);
                    setSpot(item);
                  }}
                >
                  <Thumb src={item.images[0]} className="h-12 w-16 rounded-lg" />
                  <span className="grid min-w-0 flex-1">
                    <span className="truncate font-medium">{item.title}</span>
                    <span className="truncate text-[13px] text-muted">
                      {catalog.find((row) => row.slug === item.type)?.label ?? item.type}, {item.address}
                    </span>
                  </span>
                  <Icon name="right" className="size-4 text-muted" />
                </button>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      {story && tab === "itineraries" ? (
        <Card
          flush
          title="Itineraries"
          actions={
            <Link href={`/stories/${story.slug}/itineraries/new`} className={buttonClass.quiet}>
              <Icon name="plus" />
              Add an itinerary
            </Link>
          }
        >
          {story.itineraries.length === 0 ? <Empty icon="book" title="No itineraries yet" /> : null}
          <ul className="divide-y divide-line border-t border-line empty:hidden">
            {story.itineraries.map((itinerary) => (
              <li key={itinerary.slug}>
                <Link href={`/stories/${story.slug}/itineraries/${itinerary.slug}`} className="flex items-center gap-4 px-5 py-3 hover:bg-canvas">
                  <Thumb src={itinerary.coverUrl} className="h-12 w-16 rounded-lg" />
                  <span className="grid min-w-0 flex-1">
                    <span className="truncate font-medium">{itinerary.title}</span>
                    <span className="text-[13px] text-muted">{count(itinerary.days.length, "day")}</span>
                  </span>
                  <Icon name="right" className="size-4 text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      {spot ? (
        <Modal wide title={spotCreating ? "New spot" : spot.title || "Spot"} onClose={() => setSpot(null)}>
          <form onSubmit={saveSpot} className="grid gap-5">
            {error ? <p className="text-danger">{error}</p> : null}
            <div className="grid gap-4 sm:grid-cols-2">
              {spotCreating ? (
                <Field label="Id" hint="Short and without spaces, such as wat-pho">
                                    <input
                                      className={controlClass}
                                      value={spot.id}
                                      onChange={(event) => setSpot({ ...spot, id: event.target.value })}
                                      required
                                    />
                                  </Field>
              ) : null}
              <Field label="Title">
                <input
                  className={controlClass}
                  value={spot.title}
                  onChange={(event) => setSpot({ ...spot, title: event.target.value })}
                  required
                />
              </Field>
              <Field label="Type">
                <select
                  className={controlClass}
                  value={spot.type}
                  onChange={(event) =>
                    setSpot({ ...spot, type: event.target.value as Spot["type"] })
                  }
                >
                  {catalog.map((item) => (
                    <option key={item.slug} value={item.slug}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Address" wide>
                <input
                  className={controlClass}
                  value={spot.address}
                  onChange={(event) => setSpot({ ...spot, address: event.target.value })}
                  required
                />
              </Field>
              <Field label="Description" wide>
                <textarea
                  className={`${controlClass} min-h-24`}
                  value={spot.description}
                  onChange={(event) =>
                    setSpot({ ...spot, description: event.target.value })
                  }
                  required
                />
              </Field>
              <NumberField
                label="Minutes there"
                value={spot.avgMinutes}
                onChange={(avgMinutes) => setSpot({ ...spot, avgMinutes })}
              />
              <NumberField
                label="Cost in rupees"
                value={spot.avgCostThb}
                onChange={(avgCostThb) => setSpot({ ...spot, avgCostThb })}
              />
              <NumberField
                label="Latitude"
                value={spot.lat}
                onChange={(lat) => setSpot({ ...spot, lat })}
              />
              <NumberField
                label="Longitude"
                value={spot.lng}
                onChange={(lng) => setSpot({ ...spot, lng })}
              />
              <Field label="Picture links" hint="One on each line" wide>
                <textarea
                  className={`${controlClass} min-h-20`}
                  value={spot.images.join("\n")}
                  onChange={(event) =>
                    setSpot({
                      ...spot,
                      images: event.target.value.split("\n").map((line) => line.trim()).filter(Boolean),
                    })
                  }
                />
              </Field>
              <Field label="Tags" hint="Put a comma between them" wide>
                <input
                  className={controlClass}
                  value={spot.tags.join(", ")}
                  onChange={(event) =>
                    setSpot({
                      ...spot,
                      tags: event.target.value.split(",").map((tag) => tag.trim()).filter(Boolean),
                    })
                  }
                />
              </Field>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              {spotCreating ? null : (
                <ConfirmButton label="Delete spot" title={`Delete ${spot.title}?`} effect="Itineraries that use it lose it. This cannot be undone." disabled={pending} onConfirm={() => removeSpot(spot.id)} />
              )}
              <PrimaryButton type="submit" disabled={pending}>
                Save spot
              </PrimaryButton>
            </div>
          </form>
        </Modal>
      ) : null}
    </div>
  );
}

function toDraft(story: Story): StoryDraft {
  return {
    slug: story.slug,
    title: story.title,
    summary: story.summary,
    coverUrl: story.coverUrl,
    destination: story.destination,
    creator: story.creator,
  };
}

function normalizeSpot(spot: Spot): Spot {
  return {
    ...spot,
    images: spot.images.filter(Boolean),
    tags: spot.tags.filter(Boolean),
  };
}

function NumberField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <Field label={label}>
      <input
        className={controlClass}
        type="number"
        step="any"
        value={Number.isNaN(value) ? "" : value}
        onChange={(event) => onChange(Number(event.target.value))}
        required
      />
    </Field>
  );
}
