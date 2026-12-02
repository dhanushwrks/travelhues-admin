"use client";

import { useRouter } from "next/navigation";

import { ListingForm } from "@/components/listing-form";
import { adminApi } from "@/lib/api";
import type { Listing } from "@/lib/types";

export default function NewListingPage() {
  const router = useRouter();

  async function save(body: Partial<Listing>) {
    const created = await adminApi.createListing(body);
    router.push(`/listings/${created.id}`);
  }

  return (
    <div className="grid gap-6">
      <h1 className="text-3xl font-medium tracking-tight">New listing</h1>
      <ListingForm onSave={save} submitLabel="Create listing" />
    </div>
  );
}
