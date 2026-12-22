# Admin controls

What each page sets. The API side is in the travelhues-api wiki, `concepts/admin-desk.md`.

| Page | What an admin can do | API |
|------|----------------------|-----|
| Desk `/` | See trips planned, people, AI use, and what needs them | `/admin/desk` |
| Accounts `/people` | Find, suspend with a reason, restore, set a creator's follower band | `/admin/desk/people`, `/admin/creators/:id/follower-band` |
| Creator content `/creator-content` | Feature trips; take down or put back trips, group trips and promo items | `/admin/desk/content` |
| Home videos `/videos` | Promote or hide creators' videos | `/admin/trip-videos` |
| Costs and visas `/travel-info` | Change trip costs; see which visa rules to check (rules are changed in code) | `/admin/desk/costs`, `/admin/desk/entry-rules` |
| Fees and payouts `/money` | Fee, suggested prices, record payouts (moves no money) | `/admin/commerce/settings`, `/admin/price-bands`, `/admin/desk/payouts`, `/admin/payouts/run` |
| AI use `/ai` | Today's use, daily limits, pause AI | `/admin/desk/ai` |
| History `/history` | What was changed under `/admin/desk` | `/admin/desk/history` |

The desk never shows what is in a traveller's trip, their files or passport dates, and only part of an email address. Taking something off always asks for a reason.

Shared code: `src/lib/use-desk.ts` (load, change, message), `src/components/page-parts.tsx` (heading, tabs, reason form), `src/lib/format.ts`.
