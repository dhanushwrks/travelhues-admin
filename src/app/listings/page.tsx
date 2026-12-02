"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { adminApi } from "@/lib/api";
import type { Listing, ListingAnalytics } from "@/lib/types";

export default function ListingsPage() {
  const [items, setItems] = useState<Listing[] | null>(null);
  const [stats, setStats] = useState<ListingAnalytics | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    adminApi
      .listings()
      .then(setItems)
      .catch((caught: unknown) => {
        setError(caught instanceof Error ? caught.message : "Could not load listings");
      });
    adminApi.listingAnalytics().then(setStats).catch(() => undefined);
  }, []);

  const byId = new Map(stats?.listings.map((row) => [row.listingId, row]));

  return (
    <div className="grid gap-8">
      <div className="flex items-end justify-between gap-4">
        <div className="grid gap-1">
          <h1 className="text-3xl font-medium tracking-tight">Stays and activities</h1>
          <p className="max-w-lg text-sm text-ink/75">
            Affiliate listings shown as similar and nearby cards under creator stays, activities
            and other spots. Taps go through a tracked link.
          </p>
        </div>
        <Link href="/listings/new" className="rounded-md bg-red px-4 py-2 text-sm text-white">
          New listing
        </Link>
      </div>
      {stats ? (
        <p className="text-sm text-ink/75">
          {stats.impressions} impressions · {stats.clicks} clicks ·{" "}
          {(stats.ctr * 100).toFixed(1)}% click rate
        </p>
      ) : null}
      {error ? <p className="text-sm text-red">{error}</p> : null}
      {items === null && !error ? <p className="text-sm">Loading listings</p> : null}
      <ul className="divide-y divide-line border-y border-line">
        {items?.map((item) => {
          const row = byId.get(item.id);
          return (
            <li key={item.id}>
              <Link href={`/listings/${item.id}`} className="flex items-center gap-4 py-3">
                {item.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.imageUrl} alt="" className="h-12 w-16 shrink-0 rounded-sm object-cover" />
                ) : (
                  <span className="h-12 w-16 shrink-0 rounded-sm bg-line" />
                )}
                <span className="grid min-w-0 gap-0.5">
                  <span className="truncate text-lg">{item.title}</span>
                  <span className="text-sm text-ink/70">
                    {item.kind} · {item.city || "No city"} · {item.partnerName} · {item.status}
                    {row ? ` · ${row.impressions} views, ${row.clicks} clicks` : ""}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      {items?.length === 0 ? <p className="text-sm text-ink/70">No listings yet.</p> : null}
    </div>
  );
}
