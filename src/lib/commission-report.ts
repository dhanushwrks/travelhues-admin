import type { CommissionRow } from "@/lib/types";

/** Reads a partner's report. Every partner names its columns differently, so we guess and let the desk correct it. */

export type Report = { headers: string[]; rows: string[][] };
export type DateOrder = "day" | "month";
export type Columns = Record<keyof CommissionRow, number>;

export const fields: { key: keyof CommissionRow; label: string; required: boolean; like: RegExp }[] = [
  { key: "bookingRef", label: "Booking number", required: true, like: /(booking|order|reservation|action|transaction).*(id|no|number|ref|code)|^(booking|order|action)$/i },
  { key: "status", label: "Status", required: true, like: /status|state/i },
  { key: "amount", label: "Commission", required: true, like: /commission|payout|earning|your fee|profit/i },
  { key: "currency", label: "Currency", required: false, like: /currency/i },
  { key: "clickRef", label: "Our click number", required: false, like: /sub.?id|^cmp$|campaign|click.?(id|ref)|label|marker|tracking/i },
  { key: "bookedOn", label: "Booking date", required: false, like: /(booking|order|action|created|transaction|event).*(date|time|at)|^date$/i },
];

export function readCsv(text: string): Report {
  const clean = text.replace(/^\uFEFF/, "");
  const first = clean.slice(0, clean.search(/\r?\n|$/));
  const comma = [",", ";", "\t"].reduce((best, mark) => (first.split(mark).length > first.split(best).length ? mark : best));
  const table: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < clean.length; i += 1) {
    const char = clean[i];
    if (quoted) {
      if (char !== '"') cell += char;
      else if (clean[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else quoted = false;
    } else if (char === '"') quoted = true;
    else if (char === comma) {
      row.push(cell);
      cell = "";
    } else if (char === "\n") {
      table.push([...row, cell]);
      row = [];
      cell = "";
    } else if (char !== "\r") cell += char;
  }
  if (cell || row.length > 0) table.push([...row, cell]);
  const [headers = [], ...rows] = table.map((cells) => cells.map((value) => value.trim())).filter((cells) => cells.some(Boolean));
  return { headers, rows };
}

export function guessColumns(headers: string[]): Columns {
  const used = new Set<number>();
  const found = {} as Columns;
  for (const field of fields) {
    const index = headers.findIndex((header, at) => !used.has(at) && field.like.test(header));
    if (index >= 0) used.add(index);
    found[field.key] = index;
  }
  return found;
}

/** Slash dates are the ones we cannot read without knowing the order. */
export function hasUnclearDates(report: Report, columns: Columns) {
  return columns.bookedOn >= 0 && report.rows.some((row) => /^\d{1,2}[/.-]\d{1,2}[/.-]\d{4}/.test(row[columns.bookedOn] ?? ""));
}

export function toRows(report: Report, columns: Columns, currency: string, order: DateOrder): CommissionRow[] {
  return report.rows.map((row) => {
    const value = (key: keyof CommissionRow) => (columns[key] >= 0 ? (row[columns[key]] ?? "") : "");
    return {
      bookingRef: value("bookingRef"),
      clickRef: value("clickRef"),
      status: readStatus(value("status")),
      amount: readAmount(value("amount")),
      currency: (value("currency") || currency).toUpperCase(),
      bookedOn: readDate(value("bookedOn"), order),
    };
  });
}

/** Words we do not know stay as they are, and the server names the row. */
function readStatus(text: string) {
  const word = text.toLowerCase();
  if (/disapprov|not approv|cancel|reject|declin|void|revers|refund|no.?show/.test(word)) return "cancelled";
  if (/not (paid|confirm)|pending|open|new|processing|await|unconfirmed|unpaid|hold/.test(word)) return "pending";
  if (/confirm|approv|paid|complete|lock|settled/.test(word)) return "confirmed";
  return text;
}

function readAmount(text: string) {
  const digits = text.replace(/[^\d.,-]/g, "");
  // 1.234,50 is one thousand two hundred and thirty-four and a half.
  return /,\d{1,2}$/.test(digits) ? digits.replace(/\./g, "").replace(",", ".") : digits.replace(/,/g, "");
}

const months = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

function readDate(text: string, order: DateOrder) {
  const iso = /^\d{4}-\d{2}-\d{2}/.exec(text);
  if (iso) return iso[0];
  const join = (year: string, month: string, day: string) => `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  const slash = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/.exec(text);
  if (slash) return order === "day" ? join(slash[3], slash[2], slash[1]) : join(slash[3], slash[1], slash[2]);
  const named = /^(\d{1,2})[ -]([a-z]{3})[a-z]*[ ,-]+(\d{4})/i.exec(text);
  if (named) return join(named[3], String(months.indexOf(named[2].toLowerCase()) + 1), named[1]);
  return text;
}
