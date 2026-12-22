# Wiki log (travelhues-admin)

## [2026-10-02] bootstrap | LLM Wiki layout

Initialized wiki alongside travelhues-app and travelhues-api.

## [2026-12-03] feature | Hues ads desk

Added `/ads` list, `/ads/new` and `/ads/[id]` backed by `/admin/hue-ads` in travelhues-api, with a 9:16 preview.

## [2026-12-04] feature | Listings desk

Added `/listings` list with analytics, `/listings/new` and `/listings/[id]` backed by `/admin/listings` in travelhues-api. Coordinates are typed in; tracking parameter defaults to `sub_id` (Booking.com uses `label`).

## [2026-12-22] feature | Partners desk

Added `/partners`: clicks by partner and by screen, commissions by currency, and a CSV import (`src/lib/commission-report.ts` guesses the columns, the desk corrects them) backed by `/admin/partners` in travelhues-api. Shows which partners are connected and the names of the server settings they need.

## [2026-12-22] feature | Referrals desk

Added `/referrals`: creators that travellers referred in the app, by how far they got, backed by `/admin/referrals` in travelhues-api. An admin marks them contacted or closed; applied and joined come from the API, which matches profile links.

## [2026-12-22] feature | Admin controls

New pages: `/people`, `/creator-content`, `/videos`, `/travel-info`, `/money`, `/ai`, `/history`, and numbers with a "Needs you" list on the Desk. The menu is in groups. See [concepts/admin-controls.md](concepts/admin-controls.md). Needs the API with `/admin/desk` deployed first; `/videos` needs `/admin/trip-videos`.
