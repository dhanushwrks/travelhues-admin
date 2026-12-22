import { PeopleDesk } from "@/components/people-desk";

const views = ["all", "travellers", "creators", "suspended"] as const;

export default async function PeoplePage({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const { show } = await searchParams;
  return <PeopleDesk start={views.find((view) => view === show) ?? "all"} />;
}
