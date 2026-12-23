"use client";

import { useState } from "react";

import { Field, Notice, PrimaryButton, controlClass } from "@/components/fields";
import { Card, PageHead } from "@/components/page-parts";
import { adminApi } from "@/lib/api";
import type { FlightDealImportResult } from "@/lib/types";

const sampleHeader =
  "origin_iata,destination_iata,destination_city,destination_country,departure_date,return_date,price_inr,affiliate_url,story_creator_username,story_slug,status,valid_until";

export default function ImportFlightDealsPage() {
  const [csv, setCsv] = useState(`${sampleHeader}\n`);
  const [result, setResult] = useState<FlightDealImportResult | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const next = await adminApi.importFlightDeals({ csv });
      setResult(next);
    } catch (caught: unknown) {
      setError(caught instanceof Error ? caught.message : "Import failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid max-w-4xl gap-5">
      <PageHead back={{ href: "/flight-deals", label: "Flight deals" }} title="Import flight deals">
        Paste rows from a spreadsheet saved as CSV. Keep the first line: it names the columns.
      </PageHead>
      <Card>
        <form className="grid gap-4" onSubmit={submit}>
          <Field label="CSV">
            <textarea className={`${controlClass} min-h-64 font-mono text-xs`} value={csv} onChange={(event) => setCsv(event.target.value)} />
          </Field>
          <Notice error={error} saved="" />
          <div className="flex justify-end">
            <PrimaryButton type="submit" disabled={busy || csv.trim() === sampleHeader}>
              {busy ? "Importing" : "Import"}
            </PrimaryButton>
          </div>
        </form>
      </Card>
      {result ? (
        <Card title={`${result.created} added, ${result.updated} updated`} description={result.errors.length ? undefined : "Every row was fine."}>
          {result.errors.length ? (
            <ul className="grid gap-1 text-danger">
              {result.errors.map((item) => (
                <li key={`${item.row}-${item.message}`}>
                  Row {item.row}: {item.message}
                </li>
              ))}
            </ul>
          ) : null}
        </Card>
      ) : null}
    </div>
  );
}
