"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { QuietButton } from "@/components/fields";
import { ListingForm } from "@/components/listing-form";
import { adminApi } from "@/lib/api";
import type { Listing } from "@/lib/types";

export default function EditListingPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [item, setItem] = useState<Listing | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    adminApi
      .listings()
      .then((items) => {
        const match = items.find((entry) => entry.id === params.id);
        if (!match) throw new Error("Listing not found");
        setItem(match);
      })
      .catch((caught: unknown) => {
        setError(caught instanceof Error ? caught.message : "Could not load listing");
      });
  }, [params.id]);

  async function save(body: Partial<Listing>) {
    setItem(await adminApi.updateListing(params.id, body));
  }

  async function archive() {
    await adminApi.archiveListing(params.id);
    router.push("/listings");
  }

  if (error) return <p className="text-sm text-red">{error}</p>;
  if (!item) return <p className="text-sm">Loading listing</p>;

  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-3xl font-medium tracking-tight">Edit listing</h1>
        <QuietButton type="button" onClick={() => void archive()}>
          Archive
        </QuietButton>
      </div>
      <ListingForm initial={item} onSave={save} />
      <Link href="/listings" className="text-sm underline">
        Back to listings
      </Link>
    </div>
  );
}
