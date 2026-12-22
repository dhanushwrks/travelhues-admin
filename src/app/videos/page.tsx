"use client";

import { Notice, QuietButton } from "@/components/fields";
import { PageHead } from "@/components/page-parts";
import { adminApi, apiBase } from "@/lib/api";
import { count } from "@/lib/format";
import type { TripVideo } from "@/lib/types";
import { useDesk } from "@/lib/use-desk";

const sources: Record<TripVideo["source"], string> = { upload: "Uploaded", youtube: "YouTube", instagram: "Instagram" };

export default function VideosPage() {
  const { data, error, saved, pending, run } = useDesk(adminApi.videos);

  return (
    <div className="grid gap-8">
      <PageHead title="Home videos">
        Short videos creators put on their trips. Home shows ten: promoted ones first, then the newest from each creator.
      </PageHead>
      <Notice error={error} saved={saved} />
      {!data && !error ? <p className="text-sm">Loading videos</p> : null}
      {data?.length === 0 ? <p className="text-sm text-ink/70">Creators have not added any yet.</p> : null}
      {data && data.length > 0 ? (
        <ul className="divide-y divide-line border-y border-line">
          {data.map((row) => {
            const name = row.caption || row.trip?.title || "Video";
            return (
              <li key={row.id} className="grid gap-2 py-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-lg">{name}</h2>
                  <span className={`text-sm ${row.hidden ? "text-red" : "text-ink/70"}`}>
                    {row.hidden ? "Hidden" : !row.showing ? "Its trip is not live" : row.promoted ? "Promoted" : "Can show on Home"}
                  </span>
                </div>
                <p className="text-sm text-ink/70">
                  {row.by ? `@${row.by}` : "Deleted account"}
                  {row.trip ? `, on ${row.trip.title}` : ""}, {count(row.plays, "play")}, {count(row.opens, "trip opening")}
                  {row.sample ? ", sample" : ""}
                </p>
                <a
                  href={row.url.startsWith("/") ? `${apiBase}${row.url}` : row.url}
                  className="justify-self-start text-sm underline"
                  target="_blank"
                  rel="noreferrer nofollow"
                >
                  Watch ({sources[row.source]})
                </a>
                <div className="-ml-3 flex flex-wrap gap-2">
                  {row.hidden ? null : (
                    <QuietButton
                      type="button"
                      disabled={pending}
                      onClick={() =>
                        void run(() => adminApi.setVideo(row.id, { promoted: !row.promoted }), row.promoted ? `Stopped promoting ${name}` : `Promoted ${name}`)
                      }
                    >
                      {row.promoted ? "Stop promoting" : "Promote"}
                    </QuietButton>
                  )}
                  <QuietButton
                    type="button"
                    disabled={pending}
                    onClick={() => void run(() => adminApi.setVideo(row.id, { hidden: !row.hidden }), row.hidden ? `${name} can show again` : `Hid ${name}`)}
                  >
                    {row.hidden ? "Show again" : "Hide"}
                  </QuietButton>
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
