"use client";

import Link from "next/link";

import { Notice, buttonClass } from "@/components/fields";
import { Icon } from "@/components/icon";
import { ItemList } from "@/components/item-list";
import { Loading, PageHead } from "@/components/page-parts";
import { adminApi } from "@/lib/api";
import { useDesk } from "@/lib/use-desk";

export default function HueAdsPage() {
  const { data, error } = useDesk(adminApi.hueAds);
  const create = (
    <Link href="/ads/new" className={buttonClass.primary}>
      <Icon name="plus" />
      New ad
    </Link>
  );

  return (
    <div className="grid gap-5">
      <PageHead title="Hues ads" actions={create}>
        Sponsored slides shown after every 3 hues. Published ads take turns, highest priority first.
      </PageHead>
      <Notice error={error} saved="" />
      {!data && !error ? <Loading /> : null}
      {data ? (
        <ItemList
          tall
          icon="megaphone"
          search="Headline or partner"
          emptyTitle="No ads yet"
          create={create}
          lines={data.map((ad) => ({
            id: ad.id,
            href: `/ads/${ad.id}`,
            title: ad.headline,
            note: `${ad.partnerName}, ${ad.category}`,
            status: ad.status,
            image: ad.imageUrl,
            facts: [{ label: "Priority", value: String(ad.priority) }],
          }))}
        />
      ) : null}
    </div>
  );
}
