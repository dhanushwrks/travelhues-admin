export const rupees = (value: number) => `₹${value.toLocaleString("en-IN", { minimumFractionDigits: value % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;

export const count = (value: number, one: string, many = `${one}s`) => `${value.toLocaleString("en-IN")} ${value === 1 ? one : many}`;

export const day = (value: string, month: "long" | "short" = "long") =>
  new Date(value).toLocaleDateString("en-GB", month === "short" ? { day: "numeric", month } : { day: "numeric", month, year: "numeric" });

export const problem = (caught: unknown, fallback: string) => {
  if (!(caught instanceof Error)) return fallback;
  // The site can be newer than the server it talks to.
  return /^Cannot (GET|POST|PUT|PATCH|DELETE) /.test(caught.message) ? "The server does not have this yet. It comes with the next server update." : caught.message;
};

const countries = new Intl.DisplayNames("en", { type: "region" });

/** "TH" as "Thailand". Older records already hold the name. */
export const countryName = (code: string) => (/^[A-Z]{2}$/i.test(code) ? (countries.of(code.toUpperCase()) ?? code) : code);

export const ago = (value: string) => {
  const minutes = Math.round((Date.now() - Date.parse(value)) / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${count(minutes, "minute")} ago`;
  if (minutes < 1440) return `${count(Math.round(minutes / 60), "hour")} ago`;
  if (minutes < 10_080) return `${count(Math.round(minutes / 1440), "day")} ago`;
  return day(value);
};

/** True when any of the words holds what was typed. */
export const matches = (typed: string, ...words: string[]) => {
  const find = typed.trim().toLowerCase();
  return !find || words.some((word) => word.toLowerCase().includes(find));
};

/** "youtube.com/@name" from a full link. */
export const plainLink = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
