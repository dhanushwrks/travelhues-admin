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

## [2026-12-22] feature | Trip videos desk

Added `/trip-videos`: the short videos creators add to their trips, backed by `/admin/trip-videos` in travelhues-api. An admin promotes one to the front of the app's Home or hides it. Shows plays and trip opens.

## [2026-12-22] feature | Admin controls

New pages: `/people`, `/creator-content`, `/trip-videos`, `/travel-info`, `/money`, `/ai`, `/history`, and numbers with a "Needs you" list on the Desk. The menu is in groups. See [concepts/admin-controls.md](concepts/admin-controls.md). Needs the API with `/admin/desk` deployed first; `/trip-videos` needs `/admin/trip-videos`.

## [2026-12-22] design | New look for every page

White cards on a light page, a menu with icons and waiting counts, and one set of shared parts for every page and form. Lists have tabs and search, forms are in sections with a save bar that stays in reach, and dialogs replace browser pop-ups. A story's country is now picked from the open countries, because the API only takes their codes. The Overview shows trips a day and creators waiting, from `plans.daily` and `waiting` in `/admin/desk`. See "How pages are built" in [concepts/admin-controls.md](concepts/admin-controls.md).

## [2026-12-23] feature | Sign-in with email and password

The sign-in screen asks for an email and password and calls `POST /admin/login`. It needs an API that has that route, so deploy the API first.

## [2026-12-23] feature | Personal data is hidden

Accounts and the waitlist show personal data partly hidden. "Show details" asks for a reason and shows it for a minute. Needs the API with `/admin/desk/people/:id/unmask`, so deploy the API first. See [concepts/admin-controls.md](concepts/admin-controls.md).

## [2026-12-23] feature | Monthly best places

New page `/month-guides`: the guides the API writes every week for the best places of the coming month. Complete ones go live by themselves; thin ones wait here until someone reads them. Needs the API with `/admin/month-guides`, so deploy the API first. See the travelhues-api wiki, `concepts/month-guides.md`.

## [2026-12-23] feature | Website trips

New page `/website-trips`: pick which creators' trips show on app.travelhues.in. Needs the API with `/admin/website-trips`, so deploy the API first.

## [2026-12-24] feature | Invite emails and callbacks

The waitlist page emails an invite (or only copies a link), previews the email, and shows whether it went out. New page `/callbacks`. Needs the API with `/admin/callback-requests`, so deploy the API first.

## [2026-12-24] feature | Approvals

New `/approvals`: creators who joined from an invite, with their follower counts and links, to approve or decline with a reason. "Theirs" means they signed in to that account; "Typed in" means anyone could have written it. The invite form also takes country, Instagram and YouTube, which fill in the join page.

## [2026-12-24] change | API address

`src/lib/api.ts` uses `https://api.travelhues.in`.

## [2026-12-24] feature | Creator setup

New `/creator-setup`: whether email, Instagram and YouTube are switched on, the steps and setting names for what is missing, a test email, and how approval works. Keys are typed on the server only; the page never takes or shows them. With email off, the invite form makes links only, and the overview says so.

## [2026-12-27] lint | Controls page and ecosystem

Added Waitlist, Approvals and Creator setup to the controls page, and the landing page to the ecosystem page. No change to the site since pull request 10.

## [2026-12-28] feature | Give and end Pro

Accounts has Give Pro and End Pro (`src/components/pro-control.tsx`), a Pro badge and the day it runs out. The server had this since 24 December. A gift charges nobody, and History shows each one. Suspended accounts have no Give Pro.
