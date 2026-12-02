"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { adminApi } from "@/lib/api";
import type { HueAd } from "@/lib/types";

export default function HueAdsPage() {
  const [ads, setAds] = useState<HueAd[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    adminApi
      .hueAds()
      .then(setAds)
      .catch((caught: unknown) => {
        setError(caught instanceof Error ? caught.message : "Could not load ads");
      });
  }, []);

  return (
    <div className="grid gap-8">
      <div className="flex items-end justify-between gap-4">
        <div className="grid gap-1">
          <h1 className="text-3xl font-medium tracking-tight">Hues ads</h1>
          <p className="max-w-lg text-sm text-ink/75">
            Sponsored slides shown after every 3 hues in the app and on the web. Published ads
            rotate in priority order.
          </p>
        </div>
        <Link href="/ads/new" className="rounded-md bg-red px-4 py-2 text-sm text-white">
          New ad
        </Link>
      </div>
      {error ? <p className="text-sm text-red">{error}</p> : null}
      {ads === null && !error ? <p className="text-sm">Loading ads</p> : null}
      <ul className="divide-y divide-line border-y border-line">
        {ads?.map((ad) => (
          <li key={ad.id}>
            <Link href={`/ads/${ad.id}`} className="flex items-center gap-4 py-3">
              {ad.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={ad.imageUrl} alt="" className="h-16 w-9 shrink-0 rounded-sm object-cover" />
              ) : (
                <span className="h-16 w-9 shrink-0 rounded-sm bg-line" />
              )}
              <span className="grid min-w-0 gap-0.5">
                <span className="truncate text-lg">{ad.headline}</span>
                <span className="text-sm text-ink/70">
                  {ad.partnerName} · {ad.category} · {ad.status} · priority {ad.priority}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {ads?.length === 0 ? <p className="text-sm text-ink/70">No ads yet.</p> : null}
    </div>
  );
}
