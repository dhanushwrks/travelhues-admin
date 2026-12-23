"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import {
  BareButton,
  Field,
  Notice,
  PrimaryButton,
  QuietButton,
  controlClass,
} from "@/components/fields";
import { Icon } from "@/components/icon";
import { Card, ConfirmButton, PageHead, SaveBar } from "@/components/page-parts";
import { adminApi } from "@/lib/api";
import type { Block, Day, Itinerary, Spot } from "@/lib/types";

const emptyItinerary = (): Itinerary => ({
  slug: "",
  title: "",
  summary: "",
  coverUrl: "",
  days: [{ title: "Day 1", blocks: [{ kind: "note", body: "" }] }],
});

export function ItineraryDesk({
  storySlug,
  itinerarySlug,
}: {
  storySlug: string;
  itinerarySlug?: string;
}) {
  const router = useRouter();
  const creating = !itinerarySlug;
  const [itinerary, setItinerary] = useState<Itinerary>(emptyItinerary);
  const [spots, setSpots] = useState<Spot[]>([]);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let active = true;
    adminApi
      .story(storySlug)
      .then((story) => {
        if (!active) return;
        setSpots(story.spots);
        if (!itinerarySlug) {
          setItinerary((current) => ({ ...current, coverUrl: story.coverUrl }));
          return;
        }
        const found = story.itineraries.find((item) => item.slug === itinerarySlug);
        if (!found) {
          setError("That itinerary was not found");
          return;
        }
        setItinerary(found);
      })
      .catch((caught: unknown) => {
        if (active) setError(caught instanceof Error ? caught.message : "Could not load the itinerary");
      });
    return () => {
      active = false;
    };
  }, [storySlug, itinerarySlug]);

  function updateDay(index: number, day: Day) {
    setItinerary((current) => ({
      ...current,
      days: current.days.map((item, itemIndex) => (itemIndex === index ? day : item)),
    }));
  }

  async function onSave(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    setSaved("");
    try {
      if (creating) {
        const created = await adminApi.createItinerary(storySlug, itinerary);
        router.push(`/stories/${storySlug}/itineraries/${created.slug}`);
        return;
      }
      const updated = await adminApi.updateItinerary(storySlug, itinerarySlug, {
        ...itinerary,
        slug: itinerarySlug,
      });
      setItinerary(updated);
      setSaved("Saved the itinerary");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save the itinerary");
    } finally {
      setPending(false);
    }
  }

  async function onDelete() {
    if (!itinerarySlug) return;
    setPending(true);
    try {
      await adminApi.deleteItinerary(storySlug, itinerarySlug);
      router.push(`/stories/${storySlug}`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not delete the itinerary");
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSave} className="grid gap-4">
      <PageHead
        back={{ href: `/stories/${storySlug}`, label: "Back to the story" }}
        title={creating ? "New itinerary" : itinerary.title || "Itinerary"}
        actions={creating ? null : <ConfirmButton label="Delete itinerary" title={`Delete ${itinerary.title}?`} effect="This cannot be undone." disabled={pending} onConfirm={onDelete} />}
      />
      <Notice error={error} saved={saved} />
      <Card title="About it">
        <div className="grid gap-4 sm:grid-cols-2">
          {creating ? (
            <Field label="Address" hint="The end of the page’s link, such as three-slow-days">
                        <input
                          className={controlClass}
                          value={itinerary.slug}
                          onChange={(event) => setItinerary({ ...itinerary, slug: event.target.value })}
                          required
                        />
                      </Field>
          ) : null}
          <Field label="Title" wide>
            <input
              className={controlClass}
              value={itinerary.title}
              onChange={(event) => setItinerary({ ...itinerary, title: event.target.value })}
              required
            />
          </Field>
          <Field label="Cover picture link" wide>
            <input
              className={controlClass}
              value={itinerary.coverUrl}
              onChange={(event) => setItinerary({ ...itinerary, coverUrl: event.target.value })}
              required
            />
          </Field>
          <Field label="Summary" wide>
            <textarea
              className={`${controlClass} min-h-24`}
              value={itinerary.summary}
              onChange={(event) => setItinerary({ ...itinerary, summary: event.target.value })}
              required
            />
          </Field>
        </div>
      </Card>
      {itinerary.days.map((day, dayIndex) => (
        <Card
          key={dayIndex}
          title={`Day ${dayIndex + 1}`}
          actions={
            <BareButton
              type="button"
              onClick={() => setItinerary((current) => ({ ...current, days: current.days.filter((_, index) => index !== dayIndex) }))}
              disabled={itinerary.days.length === 1}
            >
              <Icon name="trash" />
              Remove day
            </BareButton>
          }
        >
          <div className="grid gap-3">
            <Field label="Day title">
              <input
                className={controlClass}
                value={day.title}
                onChange={(event) => updateDay(dayIndex, { ...day, title: event.target.value })}
                required
              />
            </Field>
            {day.blocks.map((block, blockIndex) => (
              <BlockRow
                key={blockIndex}
                block={block}
                spots={spots}
                onChange={(next) =>
                  updateDay(dayIndex, {
                    ...day,
                    blocks: day.blocks.map((item, index) =>
                      index === blockIndex ? next : item,
                    ),
                  })
                }
                onMove={(direction) => {
                  const target = blockIndex + direction;
                  if (target < 0 || target >= day.blocks.length) return;
                  const blocks = [...day.blocks];
                  const [moved] = blocks.splice(blockIndex, 1);
                  if (!moved) return;
                  blocks.splice(target, 0, moved);
                  updateDay(dayIndex, { ...day, blocks });
                }}
                onRemove={() =>
                  updateDay(dayIndex, {
                    ...day,
                    blocks: day.blocks.filter((_, index) => index !== blockIndex),
                  })
                }
              />
            ))}
            <div className="flex flex-wrap gap-2">
              <QuietButton
                type="button"
                onClick={() =>
                  updateDay(dayIndex, {
                    ...day,
                    blocks: [...day.blocks, { kind: "note", body: "" }],
                  })
                }
              >
                <Icon name="plus" />
                Add a note
              </QuietButton>
              <QuietButton
                type="button"
                onClick={() =>
                  updateDay(dayIndex, {
                    ...day,
                    blocks: [
                      ...day.blocks,
                      { kind: "spot", spotId: spots[0]?.id ?? "", body: "" },
                    ],
                  })
                }
                disabled={spots.length === 0}
              >
                <Icon name="plus" />
                Add a spot
              </QuietButton>
            </div>
          </div>
        </Card>
      ))}
      <div>
        <QuietButton type="button" onClick={() => setItinerary((current) => ({ ...current, days: [...current.days, { title: `Day ${current.days.length + 1}`, blocks: [] }] }))}>
          <Icon name="plus" />
          Add a day
        </QuietButton>
      </div>
      <SaveBar>
        <PrimaryButton type="submit" disabled={pending}>
          {creating ? "Create itinerary" : "Save itinerary"}
        </PrimaryButton>
      </SaveBar>
    </form>
  );
}

function BlockRow({
  block,
  spots,
  onChange,
  onMove,
  onRemove,
}: {
  block: Block;
  spots: Spot[];
  onChange: (block: Block) => void;
  onMove: (direction: -1 | 1) => void;
  onRemove: () => void;
}) {
  return (
    <div className="grid gap-3 rounded-lg bg-canvas p-3 md:grid-cols-[120px_minmax(0,1fr)_auto]">
      <select
        aria-label="Note or spot"
        className={`${controlClass} self-start`}
        value={block.kind}
        onChange={(event) => {
          if (event.target.value === "note") onChange({ kind: "note", body: block.body });
          else
            onChange({
              kind: "spot",
              spotId: spots[0]?.id ?? "",
              body: block.body,
            });
        }}
      >
        <option value="note">Note</option>
        <option value="spot">Spot</option>
      </select>
      <div className="grid gap-2">
        {block.kind === "spot" ? (
          <select
            aria-label="Spot"
            className={controlClass}
            value={block.spotId}
            onChange={(event) => onChange({ ...block, spotId: event.target.value })}
          >
            {spots.map((spot) => (
              <option key={spot.id} value={spot.id}>
                {spot.title}
              </option>
            ))}
          </select>
        ) : null}
        <textarea
          aria-label={block.kind === "note" ? "Note" : "What to do there"}
          className={`${controlClass} min-h-16`}
          value={block.body}
          onChange={(event) => onChange({ ...block, body: event.target.value })}
          required
        />
      </div>
      <div className="flex gap-1">
        <BareButton type="button" aria-label="Move up" onClick={() => onMove(-1)}>
          <Icon name="up" />
        </BareButton>
        <BareButton type="button" aria-label="Move down" onClick={() => onMove(1)}>
          <Icon name="down" />
        </BareButton>
        <BareButton type="button" aria-label="Remove" onClick={onRemove}>
          <Icon name="trash" />
        </BareButton>
      </div>
    </div>
  );
}
