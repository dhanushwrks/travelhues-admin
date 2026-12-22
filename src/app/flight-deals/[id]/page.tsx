"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { FlightDealForm } from "@/components/flight-deal-form";
import { Notice } from "@/components/fields";
import { ConfirmButton, Loading, PageHead } from "@/components/page-parts";
import { adminApi } from "@/lib/api";
import type { FlightDeal } from "@/lib/types";

export default function EditFlightDealPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [deal, setDeal] = useState<FlightDeal | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    adminApi
      .flightDeals()
      .then((items) => {
        const match = items.find((item) => item.id === params.id);
        if (!match) throw new Error("Deal not found");
        setDeal(match);
      })
      .catch((caught: unknown) => {
        setError(caught instanceof Error ? caught.message : "Could not load deal");
      });
  }, [params.id]);

  async function save(body: Partial<FlightDeal>) {
    await adminApi.updateFlightDeal(params.id, body);
    router.refresh();
  }

  async function archive() {
    await adminApi.archiveFlightDeal(params.id);
    router.push("/flight-deals");
  }

  return (
    <div className="grid gap-5">
      <PageHead
        back={{ href: "/flight-deals", label: "Flight deals" }}
        title="Edit deal"
        actions={deal ? <ConfirmButton label="Archive" title="Archive this deal?" effect="Travellers stop seeing it. It stays under Archived, and you can publish it again." onConfirm={archive} /> : null}
      />
      <Notice error={error} saved="" />
      {!deal && !error ? <Loading rows={4} /> : null}
      {deal ? <FlightDealForm initial={deal} onSave={save} /> : null}
    </div>
  );
}
