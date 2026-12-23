"use client";

import { useRouter } from "next/navigation";

import { ListingForm } from "@/components/listing-form";
import { PageHead } from "@/components/page-parts";
import { adminApi } from "@/lib/api";
import type { Listing } from "@/lib/types";

export default function NewListingPage() {
  const router = useRouter();

  async function save(body: Partial<Listing>) {
    const created = await adminApi.createListing(body);
    router.push(`/listings/${created.id}`);
  }

  return (
    <div className="grid gap-5">
      <PageHead back={{ href: "/listings", label: "Stays and activities" }} title="New listing" />
      <ListingForm onSave={save} submitLabel="Create listing" />
    </div>
  );
}
