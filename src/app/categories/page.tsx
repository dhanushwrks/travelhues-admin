"use client";

import { useEffect, useState } from "react";

import { BareButton, Field, Notice, PrimaryButton, QuietButton, controlClass } from "@/components/fields";
import { Icon } from "@/components/icon";
import { Loading, PageHead } from "@/components/page-parts";
import { adminApi } from "@/lib/api";
import type { SpotCatalogItem } from "@/lib/types";

export default function CategoriesPage() {
  const [catalog, setCatalog] = useState<SpotCatalogItem[] | null>(null);
  const [category, setCategory] = useState("");
  const [kindDrafts, setKindDrafts] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [pending, setPending] = useState(false);
  const [changed, setChanged] = useState(false);

  useEffect(() => {
    let active = true;
    adminApi
      .spotCatalog()
      .then((next) => {
        if (active) setCatalog(next);
      })
      .catch((caught: unknown) => {
        if (active) setError(caught instanceof Error ? caught.message : "Could not load categories");
      });
    return () => {
      active = false;
    };
  }, []);

  function update(next: SpotCatalogItem[]) {
    setSaved("");
    setChanged(true);
    setCatalog(next);
  }

  function addCategory() {
    const label = category.trim();
    if (!label || !catalog) return;
    const slug = label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    if (!slug || catalog.some((item) => item.slug === slug)) {
      setError("That category is already in the list");
      return;
    }
    setError("");
    update([...catalog, { slug, label, kinds: [] }]);
    setCategory("");
  }

  async function onSave() {
    if (!catalog) return;
    setPending(true);
    setError("");
    setSaved("");
    try {
      const next = await adminApi.saveSpotCatalog(catalog);
      setCatalog(next);
      setChanged(false);
      setSaved("Categories saved");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save categories");
    } finally {
      setPending(false);
    }
  }

  function addKind(item: SpotCatalogItem) {
    const name = (kindDrafts[item.slug] ?? "").trim();
    if (!name) return;
    if (item.kinds.some((kind) => kind.toLowerCase() === name.toLowerCase())) {
      setError(`${name} is already a kind of ${item.label}`);
      return;
    }
    setError("");
    update((catalog ?? []).map((entry) => (entry.slug === item.slug ? { ...entry, kinds: [...entry.kinds, name] } : entry)));
    setKindDrafts({ ...kindDrafts, [item.slug]: "" });
  }

  if (!catalog) {
    return (
      <div className="grid gap-5">
        <PageHead title="Categories" />
        {error ? <Notice error={error} saved="" /> : <Loading rows={4} />}
      </div>
    );
  }

  return (
    <div className="grid gap-5">
      <PageHead
        title="Categories"
        actions={
          <PrimaryButton type="button" onClick={() => void onSave()} disabled={pending || !changed}>
            {pending ? "Saving" : "Save categories"}
          </PrimaryButton>
        }
      >
        Creators pick a category and a kind when they add a spot.
      </PageHead>
      <Notice error={error} saved={saved} />
      <ul className="grid gap-4 md:grid-cols-2">
        {catalog.map((item) => (
          <li key={item.slug} className="grid content-start gap-3 rounded-xl border border-line bg-paper p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[15px] font-semibold">{item.label}</h2>
              <BareButton type="button" aria-label={`Remove ${item.label}`} onClick={() => update(catalog.filter((entry) => entry.slug !== item.slug))}>
                <Icon name="trash" />
              </BareButton>
            </div>
            <ul className="flex flex-wrap gap-1.5 empty:hidden">
              {item.kinds.map((kind) => (
                <li key={kind} className="flex items-center gap-1 rounded-full bg-mist py-0.5 pr-1 pl-3 text-[13px]">
                  {kind}
                  <button
                    type="button"
                    aria-label={`Remove ${kind}`}
                    className="grid size-6 place-items-center rounded-full text-muted hover:bg-line hover:text-ink"
                    onClick={() => update(catalog.map((entry) => (entry.slug === item.slug ? { ...entry, kinds: entry.kinds.filter((name) => name !== kind) } : entry)))}
                  >
                    <Icon name="close" className="size-3" />
                  </button>
                </li>
              ))}
            </ul>
            <form
              className="mt-auto flex gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                addKind(item);
              }}
            >
              <input className={controlClass} aria-label={`Add a kind of ${item.label}`} placeholder="Add a kind" value={kindDrafts[item.slug] ?? ""} onChange={(event) => setKindDrafts({ ...kindDrafts, [item.slug]: event.target.value })} />
              <QuietButton type="submit" disabled={!(kindDrafts[item.slug] ?? "").trim()}>
                Add
              </QuietButton>
            </form>
          </li>
        ))}
        <li className="grid content-center rounded-xl border border-dashed border-[#b3c4c9] p-5">
          <form
            className="flex items-end gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              addCategory();
            }}
          >
            <div className="flex-1">
              <Field label="New category">
                <input className={controlClass} value={category} onChange={(event) => setCategory(event.target.value)} />
              </Field>
            </div>
            <QuietButton type="submit" disabled={!category.trim()}>
              Add
            </QuietButton>
          </form>
        </li>
      </ul>
    </div>
  );
}
