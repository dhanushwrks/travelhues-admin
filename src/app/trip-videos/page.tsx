"use client";

import { useEffect, useState } from "react";

import { Notice, PrimaryButton } from "@/components/fields";
import { adminApi, apiBase } from "@/lib/api";
import type { TripVideo } from "@/lib/types";

const views = [
  { id: "home", label: "On Home", has: (row: TripVideo) => row.showing },
  { id: "waiting", label: "Trip not published", has: (row: TripVideo) => !row.showing && !row.hidden },
  { id: "hidden", label: "Hidden", has: (row: TripVideo) => row.hidden },
] as const;

const sources: Record<TripVideo["source"], string> = {
  upload: "Uploaded",
  youtube: "YouTube",
  instagram: "Instagram, opens there",
};

export default function TripVideosPage() {
  const [rows, setRows] = useState<TripVideo[] | null>(null);
  const [view, setView] = useState<(typeof views)[number]["id"]>("home");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");

  useEffect(() => {
    let active = true;
    adminApi
      .tripVideos()
      .then((next) => {
        if (active) setRows(next);
      })
      .catch((caught: unknown) => {
        if (active) setError(caught instanceof Error ? caught.message : "Could not load videos");
      });
    return () => {
      active = false;
    };
  }, []);

  async function change(row: TripVideo, body: Partial<Pick<TripVideo, "hidden" | "promoted">>, message: string) {
    setError("");
    setSaved("");
    try {
      setRows(await adminApi.setTripVideo(row.id, body));
      setSaved(message);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not update");
    }
  }

  const inView = (id: string) => rows?.filter(views.find((item) => item.id === id)?.has ?? (() => false)) ?? [];
  const visible = inView(view);

  return (
    <div className="grid gap-10">
      <div className="grid gap-1">
        <h1 className="text-3xl font-medium tracking-tight">Trip videos</h1>
        <p className="max-w-lg text-sm leading-6 text-ink/75">
          Short videos creators add to their trips. The app plays them on Home and a tap opens the trip. Home shows ten:
          promoted ones first, then creators take turns.
        </p>
      </div>
      <Notice error={error} saved={saved} />
      <div className="flex flex-wrap gap-5 text-sm">
        {views.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={view === item.id}
            className={view === item.id ? "text-ink" : "text-ink/50"}
            onClick={() => setView(item.id)}
          >
            {item.label}
            {rows ? ` ${inView(item.id).length}` : ""}
          </button>
        ))}
      </div>
      {rows === null ? (
        error ? null : <p className="text-sm">Loading videos</p>
      ) : visible.length === 0 ? (
        <p className="text-sm text-ink/70">No videos here.</p>
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {visible.map((row) => (
            <li key={row.id} className="grid gap-3 py-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-lg">{row.caption || row.trip?.title || "No caption"}</h2>
                <span className="text-sm text-ink/70">
                  {[row.promoted ? "Promoted" : "", row.sample ? "Sample" : "", sources[row.source]]
                    .filter(Boolean)
                    .join(", ")}
                </span>
              </div>
              <p className="text-sm text-ink/70">
                {row.by ? `By @${row.by}` : "From a deleted account"}
                {row.trip ? `, opens ${row.trip.title}` : ""}. {row.plays} plays, {row.opens} trip opens.
              </p>
              <a
                href={row.source === "upload" ? `${apiBase}${row.url}` : row.url}
                className="justify-self-start text-sm underline"
                target="_blank"
                rel="noreferrer nofollow"
              >
                Watch the video
              </a>
              <div className="flex items-center gap-4">
                {row.hidden ? (
                  <PrimaryButton type="button" onClick={() => void change(row, { hidden: false }, "Shown again")}>
                    Show again
                  </PrimaryButton>
                ) : (
                  <>
                    <PrimaryButton
                      type="button"
                      onClick={() =>
                        void change(
                          row,
                          { promoted: !row.promoted },
                          row.promoted ? "No longer promoted" : "Promoted to the front",
                        )
                      }
                    >
                      {row.promoted ? "Stop promoting" : "Promote"}
                    </PrimaryButton>
                    <button
                      type="button"
                      className="text-sm text-ink/70"
                      onClick={() => void change(row, { hidden: true, promoted: false }, "Hidden from Home")}
                    >
                      Hide
                    </button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
