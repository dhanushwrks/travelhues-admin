"use client";

import Link from "next/link";

import { Notice, buttonClass } from "@/components/fields";
import { Icon } from "@/components/icon";
import { ItemList } from "@/components/item-list";
import { Loading, PageHead } from "@/components/page-parts";
import { adminApi } from "@/lib/api";
import { day, rupees } from "@/lib/format";
import { useDesk } from "@/lib/use-desk";

export default function FlightDealsPage() {
  const { data, error } = useDesk(adminApi.flightDeals);
  const create = (
    <Link href="/flight-deals/new" className={buttonClass.primary}>
      <Icon name="plus" />
      New deal
    </Link>
  );

  return (
    <div className="grid gap-5">
      <PageHead
        title="Flight deals"
        actions={
          <>
            <Link href="/flight-deals/import" className={buttonClass.quiet}>
              Import CSV
            </Link>
            {create}
          </>
        }
      >
        Fares from Indian airports, each linked to a story about the place.
      </PageHead>
      <Notice error={error} saved="" />
      {!data && !error ? <Loading /> : null}
      {data ? (
        <ItemList
          icon="plane"
          search="City, airport or story"
          emptyTitle="No deals yet"
          create={create}
          lines={data.map((deal) => ({
            id: deal.id,
            href: `/flight-deals/${deal.id}`,
            title: deal.headline || `${deal.originIata} to ${deal.destinationIata}`,
            note: `${deal.headline ? `${deal.originIata} to ${deal.destinationIata}, ` : ""}${deal.destinationCity}, ${deal.storySlug ? `story: ${deal.storySlug}` : "no story"}`,
            status: deal.status,
            facts: [
              { label: "Price", value: rupees(deal.priceInr) },
              { label: "Good until", value: day(deal.validUntil, "short") },
            ],
          }))}
        />
      ) : null}
    </div>
  );
}
