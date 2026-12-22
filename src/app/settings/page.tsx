"use client";

import { useEffect, useState } from "react";

import {
  Field,
  Notice,
  PrimaryButton,
  controlClass,
} from "@/components/fields";
import { Card, Loading, PageHead, SaveBar, Switch } from "@/components/page-parts";
import { adminApi } from "@/lib/api";
import type { Settings } from "@/lib/types";

export default function SettingsPage() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [origins, setOrigins] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let active = true;
    adminApi
      .settings()
      .then((next) => {
        if (!active) return;
        setSettings(withBrandLinks(next));
        setOrigins(next.api.corsOrigins.join("\n"));
      })
      .catch((caught: unknown) => {
        if (active) setError(caught instanceof Error ? caught.message : "Could not load settings");
      });
    return () => {
      active = false;
    };
  }, []);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!settings) return;
    setPending(true);
    setError("");
    setSaved("");
    const next: Settings = {
      ...settings,
      api: {
        ...settings.api,
        corsOrigins: origins.split("\n").map((line) => line.trim()).filter(Boolean),
      },
    };
    try {
      const updated = await adminApi.saveSettings(next);
      setSettings(withBrandLinks(updated));
      setOrigins(updated.api.corsOrigins.join("\n"));
      setSaved("Saved settings");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save settings");
    } finally {
      setPending(false);
    }
  }

  if (!settings) {
    return (
      <div className="grid gap-5">
        <PageHead title="Settings" />
        {error ? <Notice error={error} saved="" /> : <Loading />}
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="grid max-w-4xl gap-4">
      <PageHead title="Settings">The app’s name and links, and what is switched on. Which countries are open has its own page.</PageHead>
      <Card title="Switched on">
        <div className="grid gap-4">
          <Switch
            label="Stories are public"
            hint="When this is off, no story shows in the app or on the website."
            checked={settings.api.contentPublished}
            onChange={(contentPublished) => setSettings({ ...settings, api: { ...settings.api, contentPublished } })}
          />
          <Switch label="Maps in the traveller app" checked={settings.app.mapsEnabled} onChange={(mapsEnabled) => setSettings({ ...settings, app: { ...settings.app, mapsEnabled } })} />
        </div>
      </Card>
      <Card title="App">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name">
            <input
              className={controlClass}
              value={settings.app.name}
              onChange={(event) =>
                setSettings({
                  ...settings,
                  app: { ...settings.app, name: event.target.value },
                })
              }
              required
            />
          </Field>
          <Field label="Website address">
            <input
              className={controlClass}
              value={settings.app.publicUrl}
              onChange={(event) =>
                setSettings({
                  ...settings,
                  app: { ...settings.app, publicUrl: event.target.value },
                })
              }
              required
            />
          </Field>
          <Field label="Tagline" wide>
            <textarea
              className={`${controlClass} min-h-20`}
              value={settings.app.tagline}
              onChange={(event) =>
                setSettings({
                  ...settings,
                  app: { ...settings.app, tagline: event.target.value },
                })
              }
              required
            />
          </Field>
        </div>
      </Card>
      <Card title="Sign-in page links" description="Leave one blank to hide it.">
        <div className="grid gap-4 sm:grid-cols-2">
          <BrandField label="LinkedIn" value={settings.app.linkedinUrl} onChange={(linkedinUrl) => setSettings({ ...settings, app: { ...settings.app, linkedinUrl } })} />
          <BrandField label="Instagram" value={settings.app.instagramUrl} onChange={(instagramUrl) => setSettings({ ...settings, app: { ...settings.app, instagramUrl } })} />
          <BrandField label="YouTube" value={settings.app.youtubeUrl} onChange={(youtubeUrl) => setSettings({ ...settings, app: { ...settings.app, youtubeUrl } })} />
          <BrandField label="Terms" value={settings.app.termsUrl} onChange={(termsUrl) => setSettings({ ...settings, app: { ...settings.app, termsUrl } })} />
          <BrandField label="Policies" value={settings.app.policiesUrl} onChange={(policiesUrl) => setSettings({ ...settings, app: { ...settings.app, policiesUrl } })} />
        </div>
      </Card>
      <Card title="Server" description="For developers.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Websites allowed to use the server" hint="One address on each line. This admin site has to stay in the list, or it stops working." wide>
            <textarea
              className={`${controlClass} min-h-28`}
              value={origins}
              onChange={(event) => setOrigins(event.target.value)}
            />
          </Field>
        </div>
      </Card>
      <Notice error={error} saved={saved} />
      <SaveBar>
        <PrimaryButton type="submit" disabled={pending}>
          {pending ? "Saving" : "Save settings"}
        </PrimaryButton>
      </SaveBar>
    </form>
  );
}

const brandLinkDefaults = {
  instagramUrl: "https://www.instagram.com/travelhues",
  linkedinUrl: "https://www.linkedin.com/company/travelhues",
  youtubeUrl: "https://www.youtube.com/@travelhues",
  termsUrl: "https://travelhues.com/terms",
  policiesUrl: "https://travelhues.com/policies",
};

function withBrandLinks(settings: Settings): Settings {
  const app = settings.app;
  return {
    ...settings,
    app: {
      ...app,
      instagramUrl: app.instagramUrl ?? brandLinkDefaults.instagramUrl,
      linkedinUrl: app.linkedinUrl ?? brandLinkDefaults.linkedinUrl,
      youtubeUrl: app.youtubeUrl ?? brandLinkDefaults.youtubeUrl,
      termsUrl: app.termsUrl ?? brandLinkDefaults.termsUrl,
      policiesUrl: app.policiesUrl ?? brandLinkDefaults.policiesUrl,
    },
  };
}

function BrandField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Field label={label}>
      <input
        className={controlClass}
        type="url"
        inputMode="url"
        value={value}
        placeholder="https://"
        onChange={(event) => onChange(event.target.value)}
      />
    </Field>
  );
}
