# Reydoni Tech: e-commerce store

Functional-first storefront + admin panel for a gadget shop, built to run cheaply on Vercel.

**Stack:** Next.js 16 (App Router, Server Actions, Cache Components) · TypeScript · Prisma 7 + Postgres (Neon) · Vercel Blob for images · Zod · Tailwind CSS.

## Local development

```bash
npm install                 # also runs `prisma generate`
cp .env.example .env        # then edit (see below)
npm run db:local            # starts a local Postgres (prisma dev) and prints its URL
#   put that postgres://… URL in .env as DATABASE_URL
#   (or use a Neon dev branch's connection string instead)
npx prisma migrate dev      # create the tables
npm run db:seed             # admin user + categories (+ sample products)
npm run dev                 # http://localhost:3000
```

Locally, with `BLOB_READ_WRITE_TOKEN` empty, uploaded images are saved in `./uploads`.

- Store: http://localhost:3000
- Admin: http://localhost:3000/admin (log in with `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env`)

## Deploy to Vercel

1. Push this repo to GitHub and import it in Vercel (**Add New → Project**).
2. In the project's **Storage** tab:
   - **Neon (Postgres)**: sets `DATABASE_URL` (pooled) and `DATABASE_URL_UNPOOLED` (direct).
     Enable a database branch per preview deployment if offered, so previews don't touch production data.
   - **Blob**: create a store and connect it to the project; it sets the Blob credentials.
3. In **Settings → Environment Variables** add `SESSION_SECRET` (32+ random chars),
   `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
4. Deploy. The build runs `prisma migrate deploy && next build` (see `vercel.json`),
   so the tables are created automatically.
5. Create the admin account once, from your machine, against the production database:
   ```bash
   # .env.production.local holds the production DATABASE_URL_UNPOOLED + ADMIN_* values
   SEED_SAMPLE_PRODUCTS=false npx dotenv -e .env.production.local -- npx prisma db seed
   ```
6. Add the client's domain under **Settings → Domains**.

Note: Vercel's free Hobby plan is for non-commercial use. Client stores need Pro; one Pro
team can host many client projects.

## How caching works (keeps database usage, and cost, low)

- Shop pages read through `src/lib/catalog.ts`, whose functions use `"use cache"` and
  `cacheTag("products" | "categories")`.
- Product pages are prerendered at build (`generateStaticParams`). Products added later
  are generated on their first visit and then served from cache.
- Admin edits and checkouts (stock changes) call `updateTag(...)`, so the store updates
  right away.
- The cart, checkout, order pages and all admin pages read the database directly, so
  prices and stock there are always live. Checkout re-checks stock inside a transaction.

## Features

**Customer side:** catalog with search, category filter, sort and "in stock only"; product
pages; cookie cart; checkout with validation; cash on delivery or bank transfer; atomic stock
reservation; private order confirmation link and "Track order" lookup. Shipping rules are in
`src/lib/store-config.ts`.

**Admin (`/admin`):** login; dashboard (revenue, orders, low stock); products (create, edit,
delete, image upload or URL, show/hide, featured, inline stock); categories; orders (filter,
status workflow, mark paid; cancelling restocks).

## Project layout

```
prisma/schema.prisma        data model
prisma/seed.ts              admin account, categories, optional sample products
src/app/(shop)/             storefront pages
src/app/admin/              admin login + panel (admin/(panel)/*)
src/app/actions/            Server Actions (cart, checkout, admin)
src/lib/catalog.ts          cached storefront queries + cache tags
src/lib/uploads.ts          image storage (Vercel Blob, or ./uploads locally)
src/lib/                    db client, auth, cart, formatting, store config
```

## Scripts

| Command | What it does |
|---|---|
| `npm run db:local` | Start a local Postgres server for development |
| `npm run db:migrate` | Create/apply a migration after editing `schema.prisma` |
| `npm run db:deploy` | Apply pending migrations (what the Vercel build runs) |
| `npm run db:seed` | Seed admin account + categories (+ samples) |
| `npm run db:studio` | Browse/edit data in Prisma Studio |
| `npm run typecheck` | Type-check the project |

## Still to do before a real launch

- Card payments (e.g. Stripe Checkout). Orders are currently COD or bank transfer, marked paid by hand.
- Order confirmation emails (e.g. Resend).
