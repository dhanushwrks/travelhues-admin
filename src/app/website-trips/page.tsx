"use client";

import { useState } from "react";

import { BareButton, Notice, QuietButton } from "@/components/fields";
import { Badge, Card, Empty, Loading, PageHead, SearchBox, Tabs, Toolbar } from "@/components/page-parts";
import { adminApi } from "@/lib/api";
import { matches } from "@/lib/format";
import { useDesk } from "@/lib/use-desk";

type Show = "all" | "on";

export default function WebsiteTripsPage() {
  const { data, error, saved, pending, run } = useDesk(adminApi.websiteTrips);
  const [show, setShow] = useState<Show>("all");
  const [typed, setTyped] = useState("");
  const picked = data?.filter((row) => row.on) ?? [];
  const all = show === "on" ? picked : (data ?? []);
  const rows = all.filter((row) => matches(typed, row.title, row.by, row.note));

  return (
    <div className="grid gap-5">
      <PageHead title="Website trips">
        Trips Travelhues wrote are always on app.travelhues.in. A creator’s trip shows there only when you pick it here. Changes take
        up to 15 minutes to appear.
      </PageHead>
      <Toolbar>
        <Tabs
          tabs={[
            { id: "all", label: "All creator trips", count: data?.length },
            { id: "on", label: "On the website", count: data ? picked.length : undefined },
          ]}
          value={show}
          onChange={setShow}
        />
        <SearchBox label="Title, place or creator" value={typed} onChange={setTyped} />
      </Toolbar>
      <Notice error={error} saved={saved} />
      {!data && !error ? <Loading /> : null}
      {data ? (
        <Card flush>
          {rows.length === 0 ? (
            <Empty icon="globe" title={all.length > 0 ? "Nothing matches" : show === "on" ? "No creator trips on the website" : "No creator trips yet"}>
              {all.length > 0 ? undefined : show === "on" ? "Visitors see only the trips Travelhues wrote." : "Trips show up here when creators make them live."}
            </Empty>
          ) : (
            <ul className="divide-y divide-line">
              {rows.map((row) => (
                <li key={row.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4">
                  <div className="grid min-w-0 flex-1 basis-72 gap-0.5">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{row.title}</span>
                      {row.on ? row.problem ? <Badge tone="warn">Picked, not showing</Badge> : <Badge tone="good">On the website</Badge> : null}
                    </span>
                    <span className="text-[13px] text-muted">
                      @{row.by}, {row.note}, {row.from === "app" ? "made in the app" : "from a story"}
                    </span>
                    {row.problem ? <span className="text-[13px] text-muted">{row.problem}</span> : null}
                  </div>
                  {row.on ? (
                    <BareButton type="button" disabled={pending} aria-label={`Remove ${row.title} from the website`} onClick={() => void run(() => adminApi.setWebsiteTrip(row.id, false), `Removed ${row.title} from the website`)}>
                      Remove
                    </BareButton>
                  ) : row.problem ? null : (
                    <QuietButton type="button" disabled={pending} aria-label={`Show ${row.title} on the website`} onClick={() => void run(() => adminApi.setWebsiteTrip(row.id, true), `${row.title} will show on the website`)}>
                      Show on website
                    </QuietButton>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
      ) : null}
    </div>
  );
}
