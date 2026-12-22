"use client";

import { useRouter } from "next/navigation";

import { FlightDealForm } from "@/components/flight-deal-form";
import { PageHead } from "@/components/page-parts";
import { adminApi } from "@/lib/api";
import type { FlightDeal } from "@/lib/types";

export default function NewFlightDealPage() {
  const router = useRouter();

  async function save(body: Partial<FlightDeal>) {
    const created = await adminApi.createFlightDeal(body);
    router.push(`/flight-deals/${created.id}`);
  }

  return (
    <div className="grid gap-5">
      <PageHead back={{ href: "/flight-deals", label: "Flight deals" }} title="New flight deal" />
      <FlightDealForm onSave={save} submitLabel="Create deal" />
    </div>
  );
}
