"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";

import { Field, Notice, PrimaryButton, controlClass } from "@/components/fields";
import { Icon, type IconName } from "@/components/icon";
import { adminApi, clearToken, readToken, signIn } from "@/lib/api";
import { problem } from "@/lib/format";
import type { DeskOverview } from "@/lib/types";

type Item = { href: string; label: string; icon: IconName; count?: (overview: DeskOverview) => number };

const groups: { label: string; items: Item[] }[] = [
  { label: "", items: [{ href: "/", label: "Overview", icon: "overview" }] },
  {
    label: "People",
    items: [
      { href: "/people", label: "Accounts", icon: "people" },
      { href: "/waitlist", label: "Waitlist", icon: "inbox", count: (row) => row.waiting },
      { href: "/approvals", label: "Approvals", icon: "check", count: (row) => row.applications ?? 0 },
      { href: "/callbacks", label: "Callbacks", icon: "clock", count: (row) => row.calls ?? 0 },
      { href: "/referrals", label: "Referrals", icon: "heart" },
      { href: "/creator-setup", label: "Creator setup", icon: "settings", count: (row) => (row.emailOn === false ? 1 : 0) },
    ],
  },
  {
    label: "Content",
    items: [
      { href: "/creator-content", label: "Creator content", icon: "route" },
      { href: "/website-trips", label: "Website trips", icon: "globe" },
      { href: "/trip-videos", label: "Home videos", icon: "video" },
      { href: "/month-guides", label: "Monthly best places", icon: "star" },
      { href: "/stories", label: "Stories", icon: "book" },
      { href: "/categories", label: "Categories", icon: "tag" },
      { href: "/countries", label: "Countries", icon: "globe" },
      { href: "/travel-info", label: "Costs and visas", icon: "passport", count: (row) => row.rulesDue.length },
    ],
  },
  {
    label: "Money",
    items: [
      { href: "/money", label: "Fees and payouts", icon: "wallet" },
      { href: "/partners", label: "Partners", icon: "link" },
      { href: "/listings", label: "Stays and activities", icon: "bed" },
      { href: "/flight-deals", label: "Flight deals", icon: "plane" },
      { href: "/ads", label: "Hues ads", icon: "megaphone" },
    ],
  },
  {
    label: "App",
    items: [
      { href: "/ai", label: "AI use", icon: "spark" },
      { href: "/settings", label: "Settings", icon: "settings" },
      { href: "/history", label: "History", icon: "clock" },
    ],
  },
];

function subscribe(onStoreChange: () => void) {
  window.addEventListener("admin-session", onStoreChange);
  return () => window.removeEventListener("admin-session", onStoreChange);
}

export function Desk({ children }: { children: React.ReactNode }) {
  const token = useSyncExternalStore(subscribe, readToken, () => null);
  if (!token) return <Login />;
  return <Shell>{children}</Shell>;
}

function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [openAt, setOpenAt] = useState("");
  const [overview, setOverview] = useState<DeskOverview | null>(null);
  // Going to a page closes the menu by itself.
  const open = openAt === pathname;

  useEffect(() => {
    let active = true;
    // The numbers are a help, so the menu works without them.
    adminApi
      .overview()
      .then((next) => {
        if (active) setOverview(next);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [pathname]);

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[236px_minmax(0,1fr)]">
      <a href="#main" className="sr-only z-50 rounded-lg bg-paper px-4 py-2 focus:not-sr-only focus:absolute focus:top-3 focus:left-3">
        Skip to the page
      </a>
      <aside
        className="sticky top-0 z-30 bg-ink text-white lg:flex lg:h-dvh lg:flex-col"
        onKeyDown={(event) => {
          if (event.key === "Escape") setOpenAt("");
        }}
      >
        <div className="flex items-center justify-between px-4 py-3 lg:px-5 lg:pt-5 lg:pb-4">
          <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
            <Image src="/travelhues-mark.png" alt="" width={30} height={30} priority />
            Travelhues
            <span className="font-normal text-white/65">Admin</span>
          </Link>
          <button
            type="button"
            aria-label={open ? "Close the menu" : "Open the menu"}
            aria-expanded={open}
            aria-controls="menu"
            className="grid size-10 place-items-center rounded-lg hover:bg-white/10 lg:hidden"
            onClick={() => setOpenAt(open ? "" : pathname)}
          >
            <Icon name={open ? "close" : "menu"} className="size-5" />
          </button>
        </div>
        <div id="menu" className={`${open ? "flex" : "hidden"} max-h-[calc(100dvh-4rem)] flex-col overflow-y-auto px-3 pb-4 lg:flex lg:max-h-none lg:min-h-0 lg:flex-1`}>
          <nav aria-label="Admin" className="grid gap-4">
            {groups.map((group) => (
              <div key={group.label} role="group" aria-label={group.label || "Start"} className="grid gap-0.5">
                {group.label ? <p className="px-3 pb-1 text-xs text-white/60">{group.label}</p> : null}
                {group.items.map((item) => (
                  <NavLink key={item.href} item={item} active={item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(`${item.href}/`)} count={overview ? (item.count?.(overview) ?? 0) : 0} />
                ))}
              </div>
            ))}
          </nav>
          <button type="button" className="mt-4 flex min-h-9 items-center gap-3 rounded-lg px-3 text-[13px] text-white/75 hover:bg-white/10 hover:text-white lg:mt-auto" onClick={clearToken}>
            <Icon name="out" />
            Sign out
          </button>
        </div>
      </aside>
      <main id="main" className="min-w-0 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
        <div className="mx-auto w-full max-w-[1160px]">{children}</div>
      </main>
    </div>
  );
}

function NavLink({ item, active, count }: { item: Item; active: boolean; count: number }) {
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={`flex min-h-9 items-center gap-3 rounded-lg px-3 text-[13px] ${active ? "bg-white/15 font-medium text-white" : "text-white/75 hover:bg-white/8 hover:text-white"}`}
    >
      <Icon name={item.icon} />
      {item.label}
      {count > 0 ? (
        <span className="ml-auto rounded-full bg-white/15 px-2 text-xs text-white tabular-nums">
          {count}
          <span className="sr-only"> to look at</span>
        </span>
      ) : null}
    </Link>
  );
}

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [shown, setShown] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      await signIn(email.trim(), password);
    } catch (caught) {
      setError(problem(caught, "Could not sign in"));
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-ink px-4">
      <form onSubmit={onSubmit} className="grid w-full max-w-sm gap-5 rounded-2xl bg-paper p-7">
        <Image src="/travelhues-mark.png" alt="" width={44} height={44} priority />
        <div className="grid gap-1">
          <h1 className="text-xl font-semibold tracking-tight">Travelhues admin</h1>
          <p className="text-muted">Sign in to run the app.</p>
        </div>
        <Field label="Email">
          <input className={controlClass} type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required autoFocus />
        </Field>
        <div className="grid gap-1.5">
          <Field label="Password">
            <input className={controlClass} type={shown ? "text" : "password"} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
          </Field>
          <label className="flex w-fit items-center gap-2 py-1 text-[13px] text-muted">
            <input type="checkbox" className="size-4 accent-ink" checked={shown} onChange={(event) => setShown(event.target.checked)} />
            Show password
          </label>
        </div>
        <Notice error={error} saved="" />
        <PrimaryButton type="submit" disabled={pending}>
          {pending ? "Signing in" : "Sign in"}
        </PrimaryButton>
      </form>
    </main>
  );
}
