"use client";

import Link from "next/link";
import { useState } from "react";

import { Notice, buttonClass } from "@/components/fields";
import { Icon } from "@/components/icon";
import { Card, Empty, Loading, PageHead, SearchBox, Thumb } from "@/components/page-parts";
import { adminApi } from "@/lib/api";
import { count, countryName, matches } from "@/lib/format";
import { useDesk } from "@/lib/use-desk";

export default function StoriesPage() {
  const { data, error } = useDesk(adminApi.stories);
  const [typed, setTyped] = useState("");
  const rows = data?.filter((row) => matches(typed, row.title, row.destination.name, row.creator.username)) ?? [];
  const create = (
    <Link href="/stories/new" className={buttonClass.primary}>
      <Icon name="plus" />
      New story
    </Link>
  );

  return (
    <div className="grid gap-5">
      <PageHead title="Stories" actions={create}>
        Each story has its own spots, and itineraries built from them.
      </PageHead>
      <SearchBox label="Title, place or creator" value={typed} onChange={setTyped} />
      <Notice error={error} saved="" />
      {!data && !error ? <Loading /> : null}
      {data && rows.length === 0 ? (
        <Card flush>
          <Empty icon="book" title={data.length === 0 ? "No stories yet" : "No story matches"} action={data.length === 0 ? create : undefined} />
        </Card>
      ) : null}
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {rows.map((row) => (
          <li key={row.slug} className="min-w-0">
            <Link href={`/stories/${row.slug}`} className="grid h-full content-start overflow-hidden rounded-xl border border-line bg-paper transition-colors hover:border-[#9fb5bb]">
              <Thumb src={row.coverUrl} className="aspect-[16/9] w-full" />
              <span className="grid gap-0.5 p-4">
                <span className="truncate text-[15px] font-semibold">{row.title}</span>
                <span className="truncate text-[13px] text-muted">
                  {row.destination.name}, {countryName(row.destination.country)}, by @{row.creator.username}
                </span>
                <span className="text-[13px] text-muted">
                  {count(row.spots.length, "spot")}, {count(row.itineraries.length, "itinerary", "itineraries")}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
