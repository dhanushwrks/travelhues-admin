# travelhues-admin overview

Next.js desk for editing TravelHues stories and platform settings consumed by **travelhues-app** and **travelhues-api**.

## Run

```bash
npm install
npm run dev -- --port 3002
```

Set `NEXT_PUBLIC_API_URL` in `.env.local` if the API is not on port 4000. Sign in with the email and password set on the API (`ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`).

## Code map

| Area | Path |
|------|------|
| Routes | `src/app/` |
| UI | `src/components/` (shared parts: see admin-controls) |
| API helpers | `src/lib/` |

## Related

- [concepts/admin-controls.md](concepts/admin-controls.md)
- [ecosystem.md](ecosystem.md)
- [concepts/domain-glossary.md](concepts/domain-glossary.md)
- [SCHEMA.md](SCHEMA.md)
