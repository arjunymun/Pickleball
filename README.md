# Doon Pickleball Academy

Full-stack court booking, membership, and club operations platform for a four-court outdoor pickleball academy on GMS Road, Dehradun (`Asia/Kolkata` timezone).

- **Live Deployment:** <https://pickleball-xi.vercel.app>
- **Customer Experience:** `/book`, `/book/review`, `/membership`, `/app`, `/sign-in`
- **Staff Operations Portal:** `/admin`, `/admin/analytics`, `/admin/customers`, `/admin/payments`, `/admin/settings`
- **System Architecture Walkthrough:** `/demo`

When live Supabase/Razorpay credentials are not connected locally, customer booking, Razorpay-style checkout, monthly membership activation, and the 4-court Staff Portal seamlessly run against a persistent local club state (`lib/academy/sandbox-store.ts`) with realistic Dehradun club activity — while real `/api/admin/*` routes and Supabase RLS remain locked down.

---

## Architecture Overview

```text
Browser (Next.js 16 App Router + React 19)
 ├── Customer Flows:      /, /book, /book/review, /membership, /app, /sign-in
 ├── Staff Workspace:     /admin, /admin/analytics, /admin/customers, /admin/payments, /admin/settings
 └── Architecture View:   /demo (isolated state-machine & analytics walkthrough)
          │
          ▼  (Same-Origin + Zod Boundary: lib/academy/http.ts)
Next.js API Routes (app/api/**)
 ├── Auth & Session:      @supabase/ssr + proxy.ts (Google OAuth + Brevo SMTP magic links)
 ├── Booking & Payments:  lib/academy/server.ts + lib/academy/payments.ts (Razorpay HMAC & capture verification)
 ├── Analytics Engine:    lib/academy/analytics.ts (utilization heatmap, channel mix, rules-based insights, CSV)
 └── Cron Recovery:       /api/cron/reconcile (CRON_SECRET bearer check)
          │
          ▼  (Service-Role-Only RPC: lib/academy/repository.ts)
Supabase PostgreSQL 17 (supabase/migrations/*)
 ├── 14 academy_* tables with RLS enabled & zero anon/authenticated grants
 ├── academy_allocations: GiST exclusion constraint preventing overlapping bookings
 └── pg_cron + pg_net: 5-min hold expiry (academy_expire) & reconciliation trigger
```

---

## Hard Engineering Problems Solved

1. **Database-Layer Double-Booking Prevention**
   - [20261003054531_academy_core.sql](file:///D:/Pickleball/supabase/migrations/20261003054531_academy_core.sql) & [20261003100000_harden_academy_schema.sql](file:///D:/Pickleball/supabase/migrations/20261003100000_harden_academy_schema.sql)
   - `academy_allocations` enforces a PostgreSQL `btree_gist` exclusion constraint on `(court_id, tstzrange(starts_at, ends_at, '[)'))` for active allocations. Concurrent checkout holds for the same court and hour cannot both commit.
2. **Zero-Trust Client Surface (RLS + Single RPC Gateway)**
   - [lib/academy/repository.ts](file:///D:/Pickleball/lib/academy/repository.ts), [lib/academy/http.ts](file:///D:/Pickleball/lib/academy/http.ts), [lib/academy/server.ts](file:///D:/Pickleball/lib/academy/server.ts)
   - All 14 `academy_*` tables lock down client access via deny-all RLS policies (`anon` and `authenticated` hold zero table `SELECT` or RPC `EXECUTE` grants). Mutations flow strictly through server-side Zod + same-origin guards into `academy_dispatch`.
3. **Server-Verified Payment & Reconciliation Loop**
   - [lib/academy/payments.ts](file:///D:/Pickleball/lib/academy/payments.ts), [20261004210443_academy_automatic_expiry.sql](file:///D:/Pickleball/supabase/migrations/20261004210443_academy_automatic_expiry.sql), [20261005002548_academy_payment_reconciliation_schedule.sql](file:///D:/Pickleball/supabase/migrations/20261005002548_academy_payment_reconciliation_schedule.sql)
   - Browser callbacks never mark a booking paid. Confirmation requires constant-time HMAC verification plus provider-fetched capture validation matching order ID, INR currency, and server price, backed by a 5-minute `pg_cron` reconciliation job.
4. **Pure Operations Analytics & Dual-Mode Club Engine**
   - [lib/academy/analytics.ts](file:///D:/Pickleball/lib/academy/analytics.ts), [lib/academy/sandbox-store.ts](file:///D:/Pickleball/lib/academy/sandbox-store.ts), [components/admin/analytics-board.tsx](file:///D:/Pickleball/components/admin/analytics-board.tsx)
   - Multi-day revenue, 06:00–24:00 IST utilization heatmaps, Playo/Hudle/District vs. direct channel mix, deterministic operations Q&A, CSV-injection-safe export, and human-approved WhatsApp outreach drafts run on one shared TypeScript engine across `/admin/analytics` and `/demo`.

---

## Business Rules

- **Courts & Hours:** 4 outdoor courts · 06:00–24:00 `Asia/Kolkata` · 1-hour slots · 14-day booking window · 10-minute checkout hold.
- **Pricing:** ₹500/hr standard court · ₹400/hr active paid member · ₹125/person-hour individual play · ₹2,500/month membership (1 daily individual hour recorded by staff; no free whole courts or banked hours).
- **Front Desk:** Staff record check-ins, cancellations/refunds, maintenance blocks, and Playo/Hudle/District reservations manually from `/admin`.

---

## Local Development & Verification

Requires Node.js `>=20.9.0`.

```powershell
npm install
npm run dev
```

Available verification commands:

```powershell
npm run lint       # ESLint (zero warnings)
npm run typecheck  # Next.js route typegen + tsc --noEmit
npm run test       # Vitest unit & component suite
npm run test:db    # 21 PostgreSQL 17 integration & concurrency tests (embedded-postgres)
npm run build      # Production Next.js build
```
