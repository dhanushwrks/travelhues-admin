# Admin controls

What each page sets. The API side is in the travelhues-api wiki, `concepts/admin-desk.md`.

| Page | What an admin can do | API |
|------|----------------------|-----|
| Overview `/` | See trips planned, people, AI use, and what needs them | `/admin/desk` |
| Accounts `/people` | Find by part of a name or the whole email, open personal details with a reason, suspend with a reason, restore, set a creator's follower band, give Pro for 7 or 30 days or until it is ended, end Pro | `/admin/desk/people`, `.../unmask`, `.../pro`, `/admin/creators/:id/follower-band` |
| Waitlist `/waitlist` | Accept or decline requests, invite a creator by email, copy an open invite link | see travelhues-api, `concepts/partner-invites.md` |
| Approvals `/approvals` | Approve or decline a creator who joined by invite; until then travellers do not see them | `/admin/desk/applications/:id/approve`, `.../decline` |
| Creator setup `/creator-setup` | See whether invite emails, Instagram and YouTube are on, send a test email | see travelhues-api, `concepts/partner-invites.md` |
| Callbacks `/callbacks` | See who asked for a call and when, open their number with a reason, mark as called or closed | `/admin/callback-requests` |
| Creator content `/creator-content` | Feature trips; take down or put back trips, group trips and promo items | `/admin/desk/content` |
| Website trips `/website-trips` | Pick which creators' trips show on app.travelhues.in | `/admin/website-trips` |
| Home videos `/trip-videos` | Promote or hide creators' videos | `/admin/trip-videos` |
| Monthly best places `/month-guides` | Read the guides the server writes each week with their sources, put one live, hide one, run it now | `/admin/month-guides` |
| Costs and visas `/travel-info` | Change trip costs; see which visa rules to check (rules are changed in code) | `/admin/desk/costs`, `/admin/desk/entry-rules` |
| Fees and payouts `/money` | Fee, suggested prices, record payouts (moves no money) | `/admin/commerce/settings`, `/admin/price-bands`, `/admin/desk/payouts`, `/admin/payouts/run` |
| AI use `/ai` | Today's use, daily limits, pause AI | `/admin/desk/ai` |
| History `/history` | What was changed under `/admin/desk` | `/admin/desk/history` |

The desk never shows what is in a traveller's trip, their files or passport dates, and only part of a traveller's name and of any email address. `PersonalDetails` (`src/components/personal-details.tsx`) shows the rest: it asks for a reason, the API keeps it in the history, and it hides again after a minute. The waitlist hides names and dates of birth the same way. Taking something off always asks for a reason.

## How pages are built

- `src/components/desk.tsx`: menu (a drawer on phones), waiting counts, sign-in.
- `src/components/page-parts.tsx`: `PageHead`, `Card`, `Badge`, `Tabs`, `SearchBox`, `Empty`, `Loading`, `Modal`, `ConfirmButton`, `OffWithReason`, `Switch`, `SaveBar`, `BarList`. Use these, not new styles for one page.
- `src/components/item-list.tsx`: any list with draft, published and archived.
- `src/components/fields.tsx`: fields, buttons and `Notice` (an error stays on the page; "saved" passes by at the bottom).
- `src/components/icon.tsx`: our own line icons, no package.
- `src/lib/use-desk.ts` (load, change, message), `src/lib/format.ts`. Colours are in `src/app/globals.css`; red text uses `danger`, and red is kept for things that remove or fail.

Anything that cannot be undone asks first in a `Modal`.
