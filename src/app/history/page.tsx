"use client";

import { useState } from "react";

import { Notice } from "@/components/fields";
import { Card, Empty, Loading, PageHead, SearchBox } from "@/components/page-parts";
import { adminApi } from "@/lib/api";
import { day, matches } from "@/lib/format";
import { useDesk } from "@/lib/use-desk";

export default function HistoryPage() {
  const { data, error } = useDesk(adminApi.history);
  const [typed, setTyped] = useState("");
  const rows = data?.filter((row) => matches(typed, row.text)) ?? [];
  const days = [...new Set(rows.map((row) => day(row.at)))];

  return (
    <div className="grid gap-5">
      <PageHead title="History">
        Suspensions, personal details that were opened, content taken down or featured, trip costs and AI changes. Everyone signs in with the same account, so it cannot
        say who did it.
      </PageHead>
      <SearchBox label="Search changes" value={typed} onChange={setTyped} />
      <Notice error={error} saved="" />
      {!data && !error ? <Loading /> : null}
      {data && rows.length === 0 ? (
        <Card flush>
          <Empty icon="clock" title={data.length === 0 ? "Nothing changed yet" : "Nothing matches"} />
        </Card>
      ) : null}
      {days.map((name) => (
        <Card key={name} title={name} flush>
          <ul className="divide-y divide-line border-t border-line">
            {rows
              .filter((row) => day(row.at) === name)
              .map((row) => (
                <li key={`${row.at}${row.text}`} className="flex gap-4 px-5 py-3">
                  <time dateTime={row.at} className="w-12 shrink-0 text-muted tabular-nums">
                    {new Date(row.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
                  </time>
                  <span className="min-w-0 break-words">{row.text}</span>
                </li>
              ))}
          </ul>
        </Card>
      ))}
    </div>
  );
}
