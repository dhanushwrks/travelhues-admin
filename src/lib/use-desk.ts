"use client";

import { useEffect, useState } from "react";

import { problem } from "@/lib/format";

/** Loads a page's data once, and runs its changes with one shared message line. `load` must not change between renders. */
export function useDesk<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let active = true;
    load()
      .then((next) => {
        if (active) setData(next);
      })
      .catch((caught: unknown) => {
        if (active) setError(problem(caught, "Could not load this page"));
      });
    return () => {
      active = false;
    };
  }, [load]);

  /** True when it worked. */
  async function run(change: () => Promise<T>, message: string) {
    setPending(true);
    setError("");
    setSaved("");
    try {
      setData(await change());
      setSaved(message);
      return true;
    } catch (caught) {
      setError(problem(caught, "Could not save"));
      return false;
    } finally {
      setPending(false);
    }
  }

  return { data, error, saved, pending, run };
}
