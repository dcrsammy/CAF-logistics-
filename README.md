# Dinma Logistics

Website and customer portal for Dinma Logistics, a China to Nigeria freight business (air and sea).

**Features**
- Customers register each China order with the store's tracking number; the warehouse scans it on arrival and it is matched to the right customer
- Unidentified parcels are saved as unclaimed and can be assigned later, or claimed automatically when the customer adds the same number
- Admin packs a customer's received parcels into one shipment and issues a single DNM tracking number
- Public tracking page (`/track`) shows status and timeline only, with no customer or goods details
- Public site: services, how it works, quote request form, WhatsApp link
- Customer accounts: each customer sees only their own shipments, a progress timeline and warehouse photos
- Admin area: create shipments, update status and weight, add notes, upload photos, read quote requests
- No online payment, price calculator or automatic messaging (by design)

**Stack:** Next.js (App Router), TypeScript, on Cloudflare Workers through OpenNext, with a Cloudflare D1 database for data, logins and photos. Everything runs on Cloudflare's free plan.

## Setup

1. Cloudflare dashboard > Workers & Pages > Create > Import a repository > this repo. Build command `npm run build`, deploy command `npx opennextjs-cloudflare deploy`. The D1 database `dinma-logistics` is created and linked on the first deploy, and its tables are made on the first visit.
2. Worker > Settings > Variables and secrets: add `ADMIN_EMAIL` (your email) and the `NEXT_PUBLIC_*` business details from `.env.example`.
   Recommended before launch: a free [Resend](https://resend.com) account, then add the secret `RESEND_API_KEY` and the variable `MAIL_FROM` (for example `Dinma Logistics <hello@yourdomain.com>`). That turns on email confirmation for new accounts and password-reset emails. Without it, sign-up works without confirming the email, so shipments only link to an account automatically once email is set up.
3. Open the site and sign up with the `ADMIN_EMAIL` address. That account is the admin.
4. Add the Guangzhou staff member: they sign up first, then
   ```bash
   npx wrangler d1 execute dinma-logistics --remote --command "UPDATE profiles SET role = 'admin' WHERE email = 'staff@example.com'"
   ```
5. Local development: `npm install`, then `npm run dev` (uses a local copy of the database).

## Moving the old data from Supabase

With the Supabase project restored, and after opening the new site once:

```bash
SUPABASE_URL=https://<project>.supabase.co SUPABASE_SERVICE_KEY=<service role key> \
  node scripts/import-to-d1.mjs > import.sql
npx wrangler d1 execute dinma-logistics --remote --file import.sql
```

This copies every table, the customer accounts and the shipment photos. Passwords can't be copied out of Supabase. With email set up (step 2), an existing customer signs up again with the same email, clicks the confirmation link, and keeps their account, shipments and parcels with the new password.

## How shipments reach customers

An admin creates a shipment for a customer's email. If the customer already has an account it shows up straight away; if not, it links automatically when they sign up with that email.

## Security notes

- Access control is enforced on the server for every query (`src/lib/d1/config.ts`), not only in the UI.
- Photos are stored privately in D1 and shown through short-lived signed links.
- Passwords are hashed (PBKDF2) and sign-in is limited to 8 wrong tries per email every 15 minutes.
- Admin pages and server actions re-check the admin role on every request.

## Deploy

Runs on Cloudflare Workers (see Setup). For a custom domain, add it to Cloudflare and attach it under Worker > Settings > Domains & Routes.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run start` | Run the production build |
| `npm run typecheck` | TypeScript check |
