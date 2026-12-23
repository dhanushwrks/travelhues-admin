"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Notice } from "@/components/fields";
import { ConfirmButton, Loading, PageHead } from "@/components/page-parts";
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

  return (
    <div className="grid gap-5">
      <PageHead
        back={{ href: "/listings", label: "Stays and activities" }}
        title="Edit listing"
        actions={item ? <ConfirmButton label="Archive" title="Archive this listing?" effect="Travellers stop seeing it. It stays under Archived, and you can publish it again." onConfirm={archive} /> : null}
      />
      <Notice error={error} saved="" />
      {!item && !error ? <Loading rows={4} /> : null}
      {item ? <ListingForm initial={item} onSave={save} /> : null}
    </div>
  );
}
