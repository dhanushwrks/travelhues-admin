"use client";

import { useState } from "react";

import { Notice, QuietButton } from "@/components/fields";
import { OffWithReason, PageHead, Tabs } from "@/components/page-parts";
import { adminApi } from "@/lib/api";
import { day } from "@/lib/format";
import type { ContentKind } from "@/lib/types";
import { useDesk } from "@/lib/use-desk";

const kinds: { id: ContentKind; label: string }[] = [
  { id: "trips", label: "Trips" },
  { id: "groups", label: "Group trips" },
  { id: "products", label: "Promo items" },
];

const statusNames: Record<string, string> = { live: "Live", draft: "Not listed", open: "Open", closed: "Closed", full: "Full" };

export default function CreatorContentPage() {
  const { data, error, saved, pending, run } = useDesk(adminApi.content);
  const [kind, setKind] = useState<ContentKind>("trips");
  const rows = data?.[kind] ?? [];

  return (
    <div className="grid gap-8">
      <PageHead title="Creator content">
        What creators publish. Featured trips come first in the app. Something you take down disappears from the app and the
        creator’s page, and a creator cannot make a taken-down trip live again.
      </PageHead>
      <Tabs tabs={kinds.map((row) => ({ ...row, label: data ? `${row.label} ${data[row.id].length}` : row.label }))} value={kind} onChange={setKind} />
      <Notice error={error} saved={saved} />
      {!data && !error ? <p className="text-sm">Loading creator content</p> : null}
      {data && rows.length === 0 ? <p className="text-sm text-ink/70">Creators have not added any yet.</p> : null}
      {rows.length > 0 ? (
        <ul className="divide-y divide-line border-y border-line">
          {rows.map((row) => (
            <li key={row.id} className="grid gap-2 py-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-lg">{row.title}</h2>
                <span className={`text-sm ${row.takenDown ? "text-red" : "text-ink/70"}`}>
                  {row.takenDown ? "Taken down" : row.featured ? "Featured" : (statusNames[row.status] ?? row.status)}
                </span>
              </div>
              <p className="text-sm text-ink/70">
                @{row.by}, {row.note}
              </p>
              {row.url ? (
                <a href={row.url} className="text-sm break-all underline" target="_blank" rel="noreferrer nofollow">
                  {row.url.replace(/^https?:\/\/(www\.)?/, "")}
                </a>
              ) : null}
              {row.takenDown ? (
                <p className="text-sm">
                  {row.takenDown.reason} ({day(row.takenDown.at)})
                </p>
              ) : null}
              <div className="-ml-3 flex flex-wrap items-center gap-2">
                {row.takenDown ? (
                  <QuietButton type="button" disabled={pending} onClick={() => void run(() => adminApi.putBack(kind, row.id), `Put back ${row.title}`)}>
                    Put back
                  </QuietButton>
                ) : (
                  <>
                    {kind === "trips" && (row.status === "live" || row.featured) ? (
                      <QuietButton
                        type="button"
                        disabled={pending}
                        onClick={() =>
                          void run(() => adminApi.feature(row.id, !row.featured), row.featured ? `Stopped featuring ${row.title}` : `Featured ${row.title}`)
                        }
                      >
                        {row.featured ? "Stop featuring" : "Feature"}
                      </QuietButton>
                    ) : null}
                    <OffWithReason
                      label="Take down"
                      effect="It disappears from the app now. People who already have the trip keep it. The creator sees the reason if they try to make it live."
                      pending={pending}
                      onConfirm={(reason) => run(() => adminApi.takeDown(kind, row.id, reason), `Took down ${row.title}`)}
                    />
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
