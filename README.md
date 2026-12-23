# travelhues-admin

Desk for editing Travelhues stories and the settings the app and API follow.

## Project wiki

Dev dictionary: [`wiki/index.md`](wiki/index.md) (schema: [`wiki/SCHEMA.md`](wiki/SCHEMA.md), raw: [`raw/`](raw/)). It talks to the admin routes on travelhues-api.

## Run

```bash
npm install
npm run dev -- --port 3002
```

Set `NEXT_PUBLIC_API_URL` in `.env.local` if the API is not on port 4000. Sign in with the email and password set on the API (`ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`).
