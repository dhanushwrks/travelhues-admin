"use client";

import Link from "next/link";
import { useState } from "react";

import { Icon, type IconName } from "@/components/icon";
import { Card, Empty, SearchBox, StatusBadge, Tabs, Thumb, Toolbar } from "@/components/page-parts";
import { matches } from "@/lib/format";

export type Line = {
  id: string;
  href: string;
  title: string;
  note: string;
  status: "draft" | "published" | "archived";
  image?: string;
  /** Short facts shown at the right, such as a price. */
  facts: { label: string; value: string }[];
};

const views = [
  { id: "all", label: "All" },
  { id: "published", label: "Published" },
  { id: "draft", label: "Drafts" },
  { id: "archived", label: "Archived" },
] as const;

/** Things with a draft, published or archived state, with search and a tab for each. */
export function ItemList({ lines, icon, search, emptyTitle, create, tall }: { lines: Line[]; icon: IconName; search: string; emptyTitle: string; create: React.ReactNode; tall?: boolean }) {
  const [view, setView] = useState<(typeof views)[number]["id"]>("all");
  const [typed, setTyped] = useState("");
  const inView = (id: string) => lines.filter((row) => (id === "all" ? row.status !== "archived" : row.status === id));
  const rows = inView(view).filter((row) => matches(typed, row.title, row.note));

  return (
    <div className="grid gap-4">
      <Toolbar>
        <Tabs tabs={views.map((row) => ({ ...row, count: inView(row.id).length }))} value={view} onChange={setView} />
        <SearchBox label={search} value={typed} onChange={setTyped} />
      </Toolbar>
      <Card flush>
        {rows.length === 0 ? <Empty icon={icon} title={lines.length === 0 ? emptyTitle : "Nothing here"} action={lines.length === 0 ? create : undefined} /> : null}
        <ul className="divide-y divide-line">
          {rows.map((row) => (
            <li key={row.id}>
              <Link href={row.href} className="flex items-center gap-4 px-5 py-3 hover:bg-canvas">
                {row.image === undefined ? null : <Thumb src={row.image} icon={icon} className={`rounded-lg ${tall ? "h-16 w-11" : "h-12 w-16"}`} />}
                <span className="grid min-w-0 flex-1 gap-0.5">
                  <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="max-w-full truncate font-medium">{row.title}</span>
                    <StatusBadge status={row.status} />
                  </span>
                  <span className="truncate text-[13px] text-muted">{row.note}</span>
                </span>
                {row.facts.map((fact) => (
                  <span key={fact.label} className="hidden w-24 text-right md:grid">
                    <span className="font-medium tabular-nums">{fact.value}</span>
                    <span className="text-xs text-muted">{fact.label}</span>
                  </span>
                ))}
                <Icon name="right" className="size-4 text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
