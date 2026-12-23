"use client";

import { useState } from "react";

import { BareButton, Notice, QuietButton } from "@/components/fields";
import { Icon } from "@/components/icon";
import { Badge, Card, Empty, Loading, OffWithReason, PageHead, SearchBox, StatusBadge, Tabs, Toolbar } from "@/components/page-parts";
import { adminApi } from "@/lib/api";
import { day, matches, plainLink } from "@/lib/format";
import type { ContentKind } from "@/lib/types";
import { useDesk } from "@/lib/use-desk";

const kinds: { id: ContentKind; label: string }[] = [
  { id: "trips", label: "Trips" },
  { id: "groups", label: "Group trips" },
  { id: "products", label: "Promo items" },
];

export default function CreatorContentPage() {
  const { data, error, saved, pending, run } = useDesk(adminApi.content);
  const [kind, setKind] = useState<ContentKind>("trips");
  const [typed, setTyped] = useState("");
  const all = data?.[kind] ?? [];
  const rows = all.filter((row) => matches(typed, row.title, row.by, row.note));

  return (
    <div className="grid gap-5">
      <PageHead title="Creator content">
        What creators publish. Featured trips come first in the app. Taken-down content leaves the app and the creator’s page, and
        a creator cannot make a taken-down trip live again.
      </PageHead>
      <Toolbar>
        <Tabs tabs={kinds.map((row) => ({ ...row, count: data?.[row.id].length }))} value={kind} onChange={setKind} />
        <SearchBox label="Title or creator" value={typed} onChange={setTyped} />
      </Toolbar>
      <Notice error={error} saved={saved} />
      {!data && !error ? <Loading /> : null}
      {data ? (
        <Card flush>
          {rows.length === 0 ? (
            <Empty icon="route" title={all.length === 0 ? "Nothing yet" : "Nothing matches"}>
              {all.length === 0 ? "What creators add shows up here." : undefined}
            </Empty>
          ) : (
            <ul className="divide-y divide-line">
              {rows.map((row) => (
                <li key={row.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4">
                  <div className="grid min-w-0 flex-1 basis-72 gap-0.5">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{row.title}</span>
                      {row.takenDown ? <Badge tone="danger">Taken down</Badge> : <StatusBadge status={row.status} />}
                      {row.featured ? (
                        <Badge tone="warn">
                          <Icon name="star" className="size-3" />
                          Featured
                        </Badge>
                      ) : null}
                    </span>
                    <span className="text-[13px] text-muted">
                      @{row.by}, {row.note}
                    </span>
                    {row.url ? (
                      <a href={row.url} className="flex w-fit items-center gap-1 text-[13px] break-all text-data hover:underline" target="_blank" rel="noreferrer nofollow">
                        {plainLink(row.url)}
                        <Icon name="external" className="size-3.5" />
                      </a>
                    ) : null}
                    {row.takenDown ? (
                      <span className="text-[13px] text-danger">
                        {row.takenDown.reason}, {day(row.takenDown.at)}
                      </span>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {row.takenDown ? (
                      <QuietButton type="button" disabled={pending} onClick={() => void run(() => adminApi.putBack(kind, row.id), `Put back ${row.title}`)}>
                        Put back
                      </QuietButton>
                    ) : (
                      <>
                        {kind === "trips" && (row.status === "live" || row.featured) ? (
                          <BareButton
                            type="button"
                            disabled={pending}
                            onClick={() => void run(() => adminApi.feature(row.id, !row.featured), row.featured ? `Stopped featuring ${row.title}` : `Featured ${row.title}`)}
                          >
                            <Icon name="star" />
                            {row.featured ? "Stop featuring" : "Feature"}
                          </BareButton>
                        ) : null}
                        <OffWithReason
                          label="Take down"
                          title={`Take down ${row.title}?`}
                          effect={`It leaves the app now.${kind === "trips" ? " People who already have the trip keep it. The creator sees your reason if they try to make it live." : ""} You can put it back.`}
                          pending={pending}
                          onConfirm={(reason) => run(() => adminApi.takeDown(kind, row.id, reason), `Took down ${row.title}`)}
                        />
                      </>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      ) : null}
    </div>
  );
}
