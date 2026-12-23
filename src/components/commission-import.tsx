"use client";

import { useState } from "react";

import { Field, Notice, PrimaryButton, QuietButton, controlClass } from "@/components/fields";
import { Card } from "@/components/page-parts";
import { adminApi } from "@/lib/api";
import {
  fields,
  guessColumns,
  hasUnclearDates,
  readCsv,
  toRows,
  type Columns,
  type DateOrder,
  type Report,
} from "@/lib/commission-report";
import type { CommissionImportResult, PartnerOverview } from "@/lib/types";

const maxRows = 1000;
const previewRows = 5;

/** A partner's CSV: pick it, check how we read it, then import. */
export function CommissionImport({
  partners,
  onImported,
}: {
  partners: PartnerOverview["partners"];
  onImported: () => void;
}) {
  const [partner, setPartner] = useState(partners[0]?.key ?? "");
  const [report, setReport] = useState<Report | null>(null);
  const [columns, setColumns] = useState<Columns | null>(null);
  const [currency, setCurrency] = useState("INR");
  const [order, setOrder] = useState<DateOrder>("day");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<CommissionImportResult | null>(null);

  async function pick(file: File | undefined) {
    setResult(null);
    setReport(null);
    setError("");
    if (!file) return;
    const next = readCsv(await file.text());
    if (next.rows.length === 0) return setError("That file has no rows. Export the report as CSV and try again.");
    setReport(next);
    setColumns(guessColumns(next.headers));
  }

  const rows = report && columns ? toRows(report, columns, currency, order) : [];
  const missing = columns ? fields.filter((field) => field.required && columns[field.key] < 0) : [];

  async function send() {
    setPending(true);
    setError("");
    const total: CommissionImportResult = { created: 0, updated: 0, matched: 0, errors: [] };
    try {
      for (let start = 0; start < rows.length; start += maxRows) {
        const part = await adminApi.importCommissions({ partner, rows: rows.slice(start, start + maxRows) });
        total.created += part.created;
        total.updated += part.updated;
        total.matched += part.matched;
        total.errors.push(...part.errors.map((item) => ({ ...item, row: item.row + start })));
      }
      setResult(total);
      setReport(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not import");
    } finally {
      setPending(false);
      onImported();
    }
  }

  return (
    <Card title="Import a commission report" description="Download the report from the partner’s site as CSV. Importing the same booking again updates it, so you can send the newest report every time.">
      <div className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Partner">
          <select className={controlClass} value={partner} onChange={(event) => setPartner(event.target.value)}>
            {partners.map((item) => (
              <option key={item.key} value={item.key}>
                {item.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="CSV file">
          <input
            type="file"
            accept=".csv,text/csv"
            className={`${controlClass} file:mr-3 file:rounded-md file:border-0 file:bg-mist file:px-2.5 file:py-0.5 file:text-[13px]`}
            onChange={(event) => {
              const input = event.target;
              void pick(input.files?.[0]).finally(() => {
                input.value = "";
              });
            }}
          />
        </Field>
      </div>
      {report && columns ? (
        <>
          <p className="text-sm">Check that each part comes from the right column.</p>
          <div className="grid gap-4 sm:grid-cols-3">
            {fields.map((field) => (
              <Field key={field.key} label={field.required ? field.label : `${field.label} (if there is one)`}>
                <select
                  className={controlClass}
                  value={columns[field.key]}
                  onChange={(event) => setColumns({ ...columns, [field.key]: Number(event.target.value) })}
                >
                  <option value={-1}>Not in the file</option>
                  {report.headers.map((header, index) => (
                    <option key={index} value={index}>
                      {header || `Column ${index + 1}`}
                    </option>
                  ))}
                </select>
              </Field>
            ))}
            {columns.currency < 0 ? (
              <Field label="Currency of every row">
                <input className={controlClass} value={currency} maxLength={3} onChange={(event) => setCurrency(event.target.value.toUpperCase())} />
              </Field>
            ) : null}
            {hasUnclearDates(report, columns) ? (
              <Field label="Dates in the file are">
                <select className={controlClass} value={order} onChange={(event) => setOrder(event.target.value as DateOrder)}>
                  <option value="day">day first, 31/12/2027</option>
                  <option value="month">month first, 12/31/2027</option>
                </select>
              </Field>
            ) : null}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="text-xs text-muted">
                <tr className="border-b border-line">
                  {fields.map((field) => (
                    <th key={field.key} className="py-2 pr-4 font-medium">
                      {field.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, previewRows).map((row, index) => (
                  <tr key={index} className="border-b border-line">
                    {fields.map((field) => (
                      <td key={field.key} className="max-w-48 truncate py-2 pr-4">
                        {row[field.key] || "None"}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {missing.length > 0 ? (
            <p className="text-sm text-danger">Choose a column for: {missing.map((field) => field.label.toLowerCase()).join(", ")}.</p>
          ) : null}
          <div className="flex gap-2">
            <PrimaryButton type="button" disabled={pending || missing.length > 0} onClick={() => void send()}>
              {pending ? "Importing" : `Import ${rows.length} ${rows.length === 1 ? "row" : "rows"}`}
            </PrimaryButton>
            <QuietButton type="button" disabled={pending} onClick={() => setReport(null)}>
              Cancel
            </QuietButton>
          </div>
        </>
      ) : null}
      <Notice
        error={error}
        saved={
          result
            ? `${result.created} new, ${result.updated} updated. ${result.matched} matched to a tap in Travelhues.`
            : ""
        }
      />
      {result && result.errors.length > 0 ? (
        <div className="grid gap-1 text-sm">
          <p className="text-danger">{result.errors.length} {result.errors.length === 1 ? "row was" : "rows were"} left out:</p>
          <ul className="grid gap-1">
            {result.errors.slice(0, 20).map((item) => (
              <li key={item.row}>
                Row {item.row}: {item.message}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      </div>
    </Card>
  );
}
