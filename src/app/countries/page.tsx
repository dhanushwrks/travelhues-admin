"use client";

import { useEffect, useState } from "react";

import { BareButton, Notice, PrimaryButton } from "@/components/fields";
import { Icon } from "@/components/icon";
import { Badge, Card, Empty, Loading, PageHead, SearchBox } from "@/components/page-parts";
import { adminApi, apiBase } from "@/lib/api";
import type { Settings } from "@/lib/types";

type Country = { code: string; name: string; flag?: string };

function countryFlag(code: string) {
  if (!/^[A-Za-z]{2}$/.test(code)) return "";
  return [...code.toUpperCase()]
    .map((char) => String.fromCodePoint(127397 + char.charCodeAt(0)))
    .join("");
}

function flagOf(country: Country) {
  return country.flag || countryFlag(country.code);
}

export default function CountriesPage() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [savedCodes, setSavedCodes] = useState<string[]>([]);
  const [openCodes, setOpenCodes] = useState<string[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      adminApi.settings(),
      fetch(`${apiBase}/countries`).then(
        (response) => {
          if (!response.ok) throw new Error("Could not load countries");
          return response.json() as Promise<Country[]>;
        },
      ),
    ])
      .then(([nextSettings, nextCountries]) => {
        if (!active) return;
        const codes = nextSettings.app.enabledCountries ?? [];
        setSettings(nextSettings);
        setSavedCodes(codes);
        setOpenCodes(codes);
        setCountries(nextCountries);
      })
      .catch((caught: unknown) => {
        if (active) setError(caught instanceof Error ? caught.message : "Could not load countries");
      });
    return () => {
      active = false;
    };
  }, []);

  const names = new Map(countries.map((country) => [country.code, country.name]));
  const needle = query.trim().toLowerCase();
  const matches = needle
    ? countries
        .filter(
          (country) =>
            !openCodes.includes(country.code) &&
            (country.name.toLowerCase().includes(needle) ||
              country.code.toLowerCase().includes(needle)),
        )
        .slice(0, 8)
    : [];
  const dirty = !sameCodes(openCodes, savedCodes);

  async function onSave() {
    if (!settings) return;
    setPending(true);
    setError("");
    setSaved("");
    try {
      const updated = await adminApi.saveSettings({
        ...settings,
        app: { ...settings.app, enabledCountries: openCodes },
      });
      setSettings(updated);
      setSavedCodes(updated.app.enabledCountries);
      setOpenCodes(updated.app.enabledCountries);
      setSaved("Countries saved");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save countries");
    } finally {
      setPending(false);
    }
  }

  if (!settings) {
    return (
      <div className="grid gap-5">
        <PageHead title="Countries" />
        {error ? <Notice error={error} saved="" /> : <Loading rows={3} />}
      </div>
    );
  }

  return (
    <div className="grid gap-5">
      <PageHead
        title="Countries"
        actions={
          <PrimaryButton type="button" onClick={() => void onSave()} disabled={pending || !dirty}>
            {pending ? "Saving" : "Save countries"}
          </PrimaryButton>
        }
      >
        Creators can start a story or a short only in a country that is open.
      </PageHead>
      <Notice error={error} saved={saved} />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card title="Open" description={openCodes.length === 0 ? undefined : dirty ? "Not saved yet" : "Creators can publish here"} flush>
          {openCodes.length === 0 ? (
            <Empty icon="globe" title="No country is open">
              Creators cannot publish until you open one.
            </Empty>
          ) : (
            <ul className="divide-y divide-line border-t border-line">
              {openCodes.map((code) => (
                <li key={code} className="flex items-center gap-3 px-5 py-2.5">
                  <span aria-hidden className="text-xl">
                    {flagOf({ code, name: names.get(code) ?? code })}
                  </span>
                  <span className="flex-1 font-medium">{names.get(code) ?? code}</span>
                  {savedCodes.includes(code) ? null : <Badge tone="warn">New</Badge>}
                  <BareButton
                    type="button"
                    aria-label={`Close ${names.get(code) ?? code}`}
                    onClick={() => {
                      setSaved("");
                      setOpenCodes(openCodes.filter((item) => item !== code));
                    }}
                  >
                    Close
                  </BareButton>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Open another">
          <div className="grid gap-3">
            <SearchBox label="Find a country" value={query} onChange={setQuery} />
            {needle && matches.length === 0 ? <p className="text-[13px] text-muted">No country to add for that search.</p> : null}
            <ul className="grid gap-1 empty:hidden">
              {matches.map((country) => (
                <li key={country.code}>
                  <button
                    type="button"
                    className="flex min-h-10 w-full items-center gap-3 rounded-lg px-3 text-left hover:bg-canvas"
                    onClick={() => {
                      setSaved("");
                      setOpenCodes([...openCodes, country.code]);
                      setQuery("");
                    }}
                  >
                    <span aria-hidden>{flagOf(country)}</span>
                    <span className="flex-1">{country.name}</span>
                    <Icon name="plus" className="size-4 text-muted" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      </div>
    </div>
  );
}

function sameCodes(left: string[], right: string[]) {
  const a = [...left].sort();
  const b = [...right].sort();
  return a.length === b.length && a.every((code, index) => code === b[index]);
}
