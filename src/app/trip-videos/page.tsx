"use client";

import { useState } from "react";

import { Notice, QuietButton } from "@/components/fields";
import { Icon } from "@/components/icon";
import { Badge, Card, Empty, Loading, PageHead, Tabs, Thumb } from "@/components/page-parts";
import { adminApi, apiBase } from "@/lib/api";
import { count } from "@/lib/format";
import type { TripVideo } from "@/lib/types";
import { useDesk } from "@/lib/use-desk";

const sources: Record<TripVideo["source"], string> = { upload: "Uploaded", youtube: "YouTube", instagram: "Instagram" };
const full = (url: string) => (url.startsWith("/") ? `${apiBase}${url}` : url);

type View = "all" | "promoted" | "waiting" | "hidden";
const inView = (row: TripVideo, view: View) => view === "all" || (view === "hidden" ? row.hidden : view === "waiting" ? !row.showing && !row.hidden : row.promoted && !row.hidden);

export default function VideosPage() {
  const { data, error, saved, pending, run } = useDesk(adminApi.tripVideos);
  const [view, setView] = useState<View>("all");
  const rows = data?.filter((row) => inView(row, view)) ?? [];
  const tab = (id: View, label: string) => ({ id, label, count: data?.filter((row) => inView(row, id)).length });

  return (
    <div className="grid gap-5">
      <PageHead title="Home videos">
        Short videos creators put on their trips. The app’s Home shows ten: promoted ones first, then the newest from each creator.
      </PageHead>
      <Tabs tabs={[tab("all", "All"), tab("promoted", "Promoted"), tab("waiting", "Trip not live"), tab("hidden", "Hidden")]} value={view} onChange={setView} />
      <Notice error={error} saved={saved} />
      {!data && !error ? <Loading /> : null}
      {data && rows.length === 0 ? (
        <Card flush>
          <Empty icon="video" title="No videos here">
            {data.length === 0 ? "Videos creators add to their trips show up here." : undefined}
          </Empty>
        </Card>
      ) : null}
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
        {rows.map((row) => {
          const name = row.caption || row.trip?.title || "Video";
          return (
            <li key={row.id} className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-paper">
              <a href={full(row.url)} target="_blank" rel="noreferrer nofollow" aria-label={`Watch ${name}`} className="group relative block">
                <Thumb src={row.poster ? full(row.poster) : ""} icon="video" className={`aspect-[4/5] w-full ${row.hidden ? "opacity-40" : ""}`} />
                <span className="absolute inset-0 m-auto grid size-11 place-items-center rounded-full bg-ink/70 text-white group-hover:bg-ink">
                  <svg viewBox="0 0 24 24" aria-hidden className="ml-0.5 size-5" fill="currentColor">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </span>
                <span className="absolute top-2 left-2">
                  {row.hidden ? <Badge tone="danger">Hidden</Badge> : !row.showing ? <Badge>Trip is not live</Badge> : row.promoted ? <Badge tone="warn">Promoted</Badge> : null}
                </span>
              </a>
              <div className="flex flex-1 flex-col gap-3 p-3.5">
                <div className="grid gap-0.5">
                  <span className="line-clamp-2 font-medium">{name}</span>
                  <span className="truncate text-[13px] text-muted">
                    {row.by ? `@${row.by}` : "Deleted account"}, {sources[row.source]}
                    {row.sample ? ", sample" : ""}
                  </span>
                  {row.trip ? <span className="truncate text-[13px] text-muted">Opens {row.trip.title}</span> : null}
                  <span className="text-[13px] text-muted">
                    {count(row.plays, "play")}, {count(row.opens, "trip opening")}
                  </span>
                </div>
                <div className="mt-auto flex flex-wrap gap-2">
                  {row.hidden ? null : (
                    <QuietButton
                      type="button"
                      disabled={pending}
                      onClick={() => void run(() => adminApi.setTripVideo(row.id, { promoted: !row.promoted }), row.promoted ? `Stopped promoting ${name}` : `Promoted ${name}`)}
                    >
                      <Icon name="star" />
                      {row.promoted ? "Stop promoting" : "Promote"}
                    </QuietButton>
                  )}
                  <QuietButton type="button" disabled={pending} onClick={() => void run(() => adminApi.setTripVideo(row.id, row.hidden ? { hidden: false } : { hidden: true, promoted: false }), row.hidden ? `${name} can show again` : `Hid ${name}`)}>
                    {row.hidden ? "Show again" : "Hide"}
                  </QuietButton>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
