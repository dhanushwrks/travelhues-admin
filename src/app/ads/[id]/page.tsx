"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Notice } from "@/components/fields";
import { ConfirmButton, Loading, PageHead } from "@/components/page-parts";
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

  return (
    <div className="grid gap-5">
      <PageHead
        back={{ href: "/ads", label: "Hues ads" }}
        title="Edit ad"
        actions={ad ? <ConfirmButton label="Archive" title="Archive this ad?" effect="Travellers stop seeing it. It stays under Archived, and you can publish it again." onConfirm={archive} /> : null}
      />
      <Notice error={error} saved="" />
      {!ad && !error ? <Loading rows={4} /> : null}
      {ad ? <HueAdForm initial={ad} onSave={save} /> : null}
    </div>
  );
}
