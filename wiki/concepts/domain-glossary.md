# Domain glossary (admin desk)

This app is a thin client over **travelhues-api** admin routes. Prefer the API wiki for entity definitions.

| Term | In this repo |
|------|----------------|
| **Story desk** | UI for CRUD on stories/spots/itineraries via admin API |
| **Settings** | Platform defaults the app reads from `GET /settings` |
| **Listings desk** | `/listings`, `/listings/new`, `/listings/[id]` for affiliate stays and activities (`/admin/listings`); shows impressions, clicks and click rate. Starter listings are drafts with placeholder links: replace the link, then publish. |
| **Admin pass** | From `POST /admin/login`, for 12 hours; sent as Bearer token to the API |
| **ADMIN_TOKEN** | Key for scripts, not for signing in to the site |

See [ecosystem.md](ecosystem.md) for ports and env vars.
