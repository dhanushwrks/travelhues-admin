"use client";

import Link from "next/link";

import { Notice, buttonClass } from "@/components/fields";
import { Icon } from "@/components/icon";
import { ItemList } from "@/components/item-list";
import { Card, Loading, PageHead } from "@/components/page-parts";
import { adminApi } from "@/lib/api";
import { rupees } from "@/lib/format";
import { useDesk } from "@/lib/use-desk";

const load = async () => {
  const [items, stats] = await Promise.all([adminApi.listings(), adminApi.listingAnalytics().catch(() => null)]);
  return { items, stats };
};

export default function ListingsPage() {
  const { data, error } = useDesk(load);
  const byId = new Map(data?.stats?.listings.map((row) => [row.listingId, row]));
  const create = (
    <Link href="/listings/new" className={buttonClass.primary}>
      <Icon name="plus" />
      New listing
    </Link>
  );

  return (
    <div className="grid gap-5">
      <PageHead title="Stays and activities" actions={create}>
        Partner listings shown as similar and nearby cards in the app. Taps go through a tracked link.
      </PageHead>
      <Notice error={error} saved="" />
      {!data && !error ? <Loading /> : null}
      {data?.stats ? (
        <Card>
          <dl className="grid grid-cols-3 gap-4">
            {[
              ["Times shown", data.stats.impressions.toLocaleString("en-IN")],
              ["Clicks", data.stats.clicks.toLocaleString("en-IN")],
              ["Click rate", `${(data.stats.ctr * 100).toFixed(1)}%`],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-[13px] text-muted">{label}</dt>
                <dd className="text-xl font-semibold tracking-tight">{value}</dd>
              </div>
            ))}
          </dl>
        </Card>
      ) : null}
      {data ? (
        <ItemList
          icon="bed"
          search="Name, city or partner"
          emptyTitle="No listings yet"
          create={create}
          lines={data.items.map((item) => ({
            id: item.id,
            href: `/listings/${item.id}`,
            title: item.title,
            note: `${item.kind === "stay" ? "Stay" : "Activity"}, ${item.city || "no city"}, ${item.partnerName}`,
            status: item.status,
            image: item.imageUrl,
            facts: [
              { label: "Shown", value: String(byId.get(item.id)?.impressions ?? 0) },
              { label: "Clicks", value: String(byId.get(item.id)?.clicks ?? 0) },
              { label: item.priceInr ? `a ${item.priceUnit}` : "price", value: item.priceInr ? rupees(item.priceInr) : "Not shown" },
            ],
          }))}
        />
      ) : null}
    </div>
  );
}
