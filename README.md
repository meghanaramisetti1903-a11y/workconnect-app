# WorkConnect — Fair Local Work & Transparent Wages (Next.js + Neon + PWA)

WorkConnect is a full-stack, mobile-first Progressive Web App (PWA) connecting adult daily-wage workers (`18+`) directly with reviewed local employers—with upfront ₹ wages, explainable job matching, two-step payment verification, two-way ratings locked to completed jobs, safety reporting, and multi-language support (**English**, **हिंदी**, **తెలుగు**).

## Tech Stack
- **Framework**: Next.js 16 (App Router, `proxy.ts`, Cache Components, Partial Prefetching)
- **Database**: Neon Serverless Postgres (`@neondatabase/serverless` + Drizzle ORM)
- **Authentication**: Better Auth (`better-auth` + Drizzle adapter + cookie cache)
- **UI & Styling**: Tailwind CSS v4 + shadcn/ui + Light/Dark mode + Mobile bottom nav
- **PWA**: Web App Manifest (`src/app/manifest.ts`), generated app icons (`/pwa-icon/192`, `/pwa-icon/512`), offline shell (`/offline`), and Service Worker (`public/sw.js`)
- **Observability**: Vercel Custom Metrics (`@vercel/functions` `metric()`)

## Explainable Job Matching (60 / 30 / 10)
1. **60%** Required skill overlap
2. **30%** Exact city / locality match
3. **10%** Worker availability status

## Demo Sandbox Accounts (Password: `Demo12345`)
- **Worker**: `worker@demo.local`
- **Employer**: `employer@demo.local`
- **Admin**: `admin@demo.local`

## Local Development
```bash
npm install
vercel env pull .env.local --yes
npm run db:push
npm run db:seed
npm run dev
```
> If your local network DNS blocks `*.aws.neon.tech`, run `db:push` / `db:seed` / `dev` with `NODE_OPTIONS="--require ./scripts/dns-fallback.cjs"`.
