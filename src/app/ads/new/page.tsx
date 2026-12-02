"use client";

import { useRouter } from "next/navigation";

import { HueAdForm } from "@/components/hue-ad-form";
import { adminApi } from "@/lib/api";
import type { HueAd } from "@/lib/types";

export default function NewHueAdPage() {
  const router = useRouter();

  async function save(body: Partial<HueAd>) {
    const created = await adminApi.createHueAd(body);
    router.push(`/ads/${created.id}`);
  }

  return (
    <div className="grid gap-6">
      <h1 className="text-3xl font-medium tracking-tight">New ad</h1>
      <HueAdForm onSave={save} submitLabel="Create ad" />
    </div>
  );
}
