# TravelHues ecosystem

Five repositories share product vocabulary and API contracts. Each repo has its own `wiki/`; keep this page aligned across repos when links or ports change.

| Repo | Role | Default local |
|------|------|----------------|
| `travelhues-mapp` | The product: Flutter app for travellers and creators, Android first | `flutter run` |
| `travelhues-api` | The one backend: NestJS API + Supabase | `npm run start:dev` → port **4000** |
| `travelhues-admin` | Admin website, admin.travelhues.in | `npm run dev -- --port 3002` |
| `travelhues-app` | Public website app.travelhues.in: trips, places, creators, joining by invite. No sign-in | `npm run dev` → port **3000** |
| `travelhues-landingpage` | travelhues.in: landing page, waitlist, privacy, terms. No wiki of its own | `node build.mjs` |

Typical checkout layout: sibling folders under the same parent directory.

## Integration

- This desk talks to **travelhues-api** admin routes only.
- Configure `NEXT_PUBLIC_API_URL` in `.env.local` when API is not on port 4000.
- Sign in with the email and password set on the API (`POST /admin/login`); the pass lasts 12 hours or until the tab closes.

## Wiki workflow

1. Put immutable inputs in `raw/`.
2. Document admin UX and API usage here; defer domain model details to `travelhues-api` / `travelhues-app` wiki when possible.
