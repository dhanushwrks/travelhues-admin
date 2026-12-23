"use client";

import { useRouter } from "next/navigation";

import { HueAdForm } from "@/components/hue-ad-form";
import { PageHead } from "@/components/page-parts";
import { adminApi } from "@/lib/api";
import type { HueAd } from "@/lib/types";

export default function NewHueAdPage() {
  const router = useRouter();

  async function save(body: Partial<HueAd>) {
    const created = await adminApi.createHueAd(body);
    router.push(`/ads/${created.id}`);
  }

  return (
    <div className="grid gap-5">
      <PageHead back={{ href: "/ads", label: "Hues ads" }} title="New ad" />
      <HueAdForm onSave={save} submitLabel="Create ad" />
    </div>
  );
}
