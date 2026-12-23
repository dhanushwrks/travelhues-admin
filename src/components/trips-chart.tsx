"use client";

import { useState } from "react";

import { count } from "@/lib/format";

const short = (day: string) => new Date(`${day}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

/** One bar a day. Point at a day, or open the table, for its number. */
export function TripsChart({ days }: { days: { day: string; count: number }[] }) {
  const [at, setAt] = useState<number | null>(null);
  const most = Math.max(...days.map((row) => row.count), 0);
  const total = days.reduce((sum, row) => sum + row.count, 0);
  // A round top line, so its label is a whole number.
  const top = most <= 4 ? 4 : Math.ceil(most / 4) * 4;
  const shown = at === null ? null : days[at];

  return (
    <div className="grid gap-3">
      <div className="relative" onMouseLeave={() => setAt(null)}>
        <div role="img" aria-label={`${count(total, "trip")} planned in ${days.length} days, at most ${most} in one day`} className="relative ml-7 h-44">
          {[1, 0.5, 0].map((part) => (
            <div key={part} className="absolute inset-x-0 border-t border-line" style={{ bottom: `${part * 100}%` }}>
              <span className="absolute -left-7 w-5 -translate-y-1/2 text-right text-xs text-muted tabular-nums">{top * part}</span>
            </div>
          ))}
          <div className="absolute inset-0 flex">
            {days.map((row, i) => (
              <div key={row.day} className="flex h-full flex-1 items-end px-px sm:px-0.5" onMouseEnter={() => setAt(i)}>
                <div className={`w-full rounded-t-[4px] ${at === i ? "bg-ink" : "bg-data"}`} style={{ height: `${(row.count / top) * 100}%` }} />
              </div>
            ))}
          </div>
          {shown && at !== null ? (
            <div
              className="pointer-events-none absolute -top-2 z-10 rounded-lg bg-ink px-3 py-1.5 text-xs whitespace-nowrap text-white"
              style={{ left: `${((at + 0.5) / days.length) * 100}%`, transform: `translateX(-${(at / (days.length - 1)) * 100}%)` }}
            >
              {short(shown.day)}: <strong className="font-semibold">{count(shown.count, "trip")}</strong>
            </div>
          ) : null}
        </div>
        <div className="mt-2 ml-7 flex justify-between text-xs text-muted">
          <span>{short(days[0].day)}</span>
          <span>{short(days[Math.floor(days.length / 2)].day)}</span>
          <span>Today</span>
        </div>
      </div>
      <details className="text-[13px]">
        <summary className="w-fit text-muted hover:text-ink">Show as a table</summary>
        <table className="mt-2 w-full max-w-xs">
          <tbody>
            {[...days].reverse().map((row) => (
              <tr key={row.day} className="border-b border-line">
                <th scope="row" className="py-1 text-left font-normal">
                  {short(row.day)}
                </th>
                <td className="py-1 text-right tabular-nums">{row.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
