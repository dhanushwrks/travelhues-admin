export const rupees = (value: number) => `₹${value.toLocaleString("en-IN")}`;

export const count = (value: number, one: string, many = `${one}s`) => `${value.toLocaleString("en-IN")} ${value === 1 ? one : many}`;

export const day = (value: string) =>
  new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

export const problem = (caught: unknown, fallback: string) => (caught instanceof Error ? caught.message : fallback);
