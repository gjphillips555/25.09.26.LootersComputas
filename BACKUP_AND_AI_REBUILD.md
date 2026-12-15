# Looters Computas production backup and AI rebuild guide

Snapshot date: 2026-12-15 (Pacific/Auckland)
Repository: https://github.com/gjphillips555/25.09.26.LootersComputas
Branch: `backup/production-2026-12-15`
Snapshot commit: `80ed4369319d69929998f1941ee58021f97e6b27`
Default branch at snapshot: `main`

## What this backup contains

This branch is a Git snapshot of the repository at the commit above, including its tracked source files, tracked assets, configuration templates, scripts, and migration files. Git history is retained by the repository. The project uses Node 24, React 19, TanStack Start/Router/Query, Tailwind CSS v4, Better Auth, PostgreSQL/Kysely, and Vite.

Useful commands:
- `npm install`
- `npm run dev`
- `npm run typecheck`
- `npm test`
- `npm run build` (NOTE: this script also runs `npm run db:migrate`; do not run against production without reviewing migrations and taking a database backup first.)

## Critical items not contained in a Git source snapshot

A Git branch does NOT back up hosted data or secrets. Before claiming the website is fully recoverable, separately export and securely preserve:

1. A PostgreSQL database dump, including schema and required data (users, listings, orders, account balances/credits, messages, settings, and other application records as applicable).
2. Vercel environment variable NAMES and their environment scopes, plus secret VALUES in a password manager/secure vault. Never commit secrets or put them in an AI prompt.
3. Vercel project settings, build/deploy settings, domain assignments, redirects/headers, and integration configuration.
4. External service configuration and credentials: Better Auth / Google OAuth, PayPal and webhooks, Trade Me API, email/push providers, object/blob storage, and any other integrations actually enabled.
5. User-uploaded files and media stored outside Git (for example Vercel Blob or other object storage), plus a mapping of object keys to database records.
6. DNS records and domain registrar access details, stored securely.

The README documents these Better Auth / Google production variable names: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `DATABASE_URL`, and `VITE_AUTH_ENABLED`. It also documents optional `TRADEME_CONSUMER_KEY` and `TRADEME_CONSUMER_SECRET`. Other live integrations must be inventoried from the actual production project rather than guessed.

## Known asset caution at snapshot time

The latest commit message says the Siftah Plates hero swap was held until image assets could be committed. The prior homepage image swap was also held. Therefore, do not assume this snapshot contains those proposed replacement images. Verify all production image/video references and recover any missing originals from the source media store before a rebuild or asset replacement.

## AI-assisted recreation instructions

Give an AI coding agent this repository and this guide. Instruct it to:

- Recreate the existing Looters Computas website from the snapshot, preserving the current brand spelling, routes, layouts, responsive behaviour, listing flows, account features, and existing integrations.
- Audit every route and all referenced assets before changing anything; report missing assets rather than silently replacing them with placeholders.
- Read and understand all database migrations and data access code before touching the database.
- Produce a dependency/configuration inventory and a list of required environment variable NAMES (never values).
- Build and test in a separate development project and database first.
- Compare the rebuilt site against the current production site route by route.
- Never deploy to, detach, reassign, or change DNS for `looterscomputas.online` or `www.looterscomputas.online` without the owner's explicit approval.
- Never run destructive migrations, reset production data, overwrite the production project, or replace production assets without an independently verified backup and explicit approval.

## Recovery order

1. Clone this repository and check out `backup/production-2026-12-15`.
2. Restore a copy of the database into a non-production environment.
3. Restore the required environment variables and external service settings from the secure vault.
4. Restore externally stored media and verify every referenced object.
5. Run type checks and tests; review migrations separately.
6. Deploy to an isolated preview project and test end-to-end.
7. Only after owner approval, plan any production cutover with a rollback path.

This is a source-code snapshot and rebuild checklist, not proof that the database, secrets, DNS, external media, or third-party services have also been backed up.
