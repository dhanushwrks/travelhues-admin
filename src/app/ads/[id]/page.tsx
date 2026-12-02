"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { QuietButton } from "@/components/fields";
import { HueAdForm } from "@/components/hue-ad-form";
import { adminApi } from "@/lib/api";
import type { HueAd } from "@/lib/types";

export default function EditHueAdPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [ad, setAd] = useState<HueAd | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    adminApi
      .hueAds()
      .then((items) => {
        const match = items.find((item) => item.id === params.id);
        if (!match) throw new Error("Ad not found");
        setAd(match);
      })
      .catch((caught: unknown) => {
        setError(caught instanceof Error ? caught.message : "Could not load ad");
      });
  }, [params.id]);

  async function save(body: Partial<HueAd>) {
    setAd(await adminApi.updateHueAd(params.id, body));
  }

  async function archive() {
    await adminApi.archiveHueAd(params.id);
    router.push("/ads");
  }

  if (error) return <p className="text-sm text-red">{error}</p>;
  if (!ad) return <p className="text-sm">Loading ad</p>;

  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-3xl font-medium tracking-tight">Edit ad</h1>
        <QuietButton type="button" onClick={() => void archive()}>
          Archive
        </QuietButton>
      </div>
      <HueAdForm initial={ad} onSave={save} />
      <Link href="/ads" className="text-sm underline">
        Back to ads
      </Link>
    </div>
  );
}
