"use client";

import { Notice } from "@/components/fields";
import { PageHead } from "@/components/page-parts";
import { adminApi } from "@/lib/api";
import { useDesk } from "@/lib/use-desk";

export default function HistoryPage() {
  const { data, error, saved } = useDesk(adminApi.history);
  return (
    <div className="grid gap-8">
      <PageHead title="History">
        Suspensions, content taken down or featured, trip costs and AI changes, newest first. Everyone signs in with the same
        token, so it cannot say who did it.
      </PageHead>
      <Notice error={error} saved={saved} />
      {!data && !error ? <p className="text-sm">Loading history</p> : null}
      {data?.length === 0 ? <p className="text-sm text-ink/70">Nothing changed yet.</p> : null}
      <ul className="divide-y divide-line text-sm">
        {data?.map((row) => (
          <li key={`${row.at}${row.text}`} className="grid gap-1 py-3 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-4">
            <time dateTime={row.at} className="text-ink/70">
              {new Date(row.at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
            </time>
            <span>{row.text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
