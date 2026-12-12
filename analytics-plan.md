# KandiStore — Free Website Analytics Plan & Setup Guide

> **Goal:** Track daily, weekly, and monthly visitors, key buyer/seller actions, popular products & stores, search trends, conversion funnels, and traffic/device insights for **KandiStore** (`kandistore.atolldesk.com`) at **\$0/month**—built to fit cleanly into the existing **Next.js 15 + Supabase + Vercel + Recharts** stack.
>
> **Status:** Planning complete — ready to implement whenever you ask me to set it up.

---

## 1. Recommended Free Architecture

### The Best Free Approach for KandiStore: **First-Party Supabase Analytics (Core) + Optional Free Companion**

Because KandiStore already runs on **Next.js 15 (App Router)**, **Supabase PostgreSQL**, and **Vercel**, and already has **`recharts`**, **`date-fns`**, and **`lucide-react`** installed in `package.json`, we can build a fast, privacy-friendly, **100% free first-party analytics system** directly inside your existing Master Admin panel (`/admin/analytics`)—with **zero extra accounts, zero extra monthly fees, and zero extra npm packages required**.

Optionally, you can also attach **Vercel Web Analytics** (free Hobby tier) or **Microsoft Clarity** (free forever for mobile tap heatmaps) in 2 minutes as a companion.

### Comparison of Free Analytics Options

| Option | Monthly Cost | Free Limits | Ad-Blocker Safe? | Custom KandiStore Actions? | Built Into `/admin` & `/store`? | Best Role |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **1. First-Party Supabase + `/admin/analytics` (Recommended Core)** | **\$0** | Uses existing Supabase 500 MB DB (~5–15 MB/yr with rollup) | **Yes (100%)** — same-domain `/api/analytics/track` | **Yes — unlimited** (Buy Now, Viber, Call, Search, Item Code, Bank Copy, etc.) | **Yes** — Master Admin dashboard + optional Seller Hub stats | **Primary Analytics Engine** |
| **2. Vercel Web Analytics** | **\$0** (Hobby) | 50,000 events/mo, 30-day retention | Partially (proxied via Vercel) | No (custom events require Vercel Pro) | No (Vercel Dashboard only) | **Optional backup** for edge traffic & Web Vitals |
| **3. Microsoft Clarity** | **\$0** (Forever) | Unlimited heatmaps & session replays | Often blocked by ad-blockers | Basic | No (Clarity web portal) | **Optional add-on** to see where mobile users tap/drop off |
| **4. PostHog Cloud** | **\$0** | 1M events/mo + 5k replays/mo | Only with reverse proxy | Yes | No (external portal) | Good alternative if you prefer an external BI tool |
| **5. Google Analytics 4 (GA4)** | **\$0** | Unlimited standard events | **No** (loses 20–40% on iOS/Safari/Brave) | Yes (complex setup) | No (external portal) | Only needed if running Google Ads / SEO campaigns |
| **6. Umami Cloud** | **\$0** (Hobby) | 100k events/mo | Often blocked without proxy | Yes | No (external portal) | Lightweight external pageview dashboard |

### Why First-Party Supabase Analytics Wins as the Core for KandiStore

1. **Zero Ad-Blocker / Safari ITP Loss:** Requests go to `POST /api/analytics/track` on `kandistore.atolldesk.com`. Mobile Safari, iOS PWA Home Screen apps, and ad-blockers don't block it.
2. **Exact Maldives Timezone (`Indian/Maldives`, UTC+5):** "Today", "This Week", and "This Month" match local Kanditheemu days—not UTC midnight.
3. **Deep Marketplace Attribution:** Every event links directly to your real `product_id`, `store_id`, `item_code`, and `category` tables in Supabase.
4. **Powers Both Master Admin AND Seller Insights:** You get full island-wide stats in `/admin/analytics`, and (optionally in Phase 2) each seller can see their own item views & Viber/Buy clicks inside `/store`—something GA4 and Vercel Analytics cannot give sellers.
5. **No Cookie Banner Needed:** Uses an anonymous, non-PII first-party visitor ID—no personal data, no third-party tracking cookies, no cross-site profiling.

---

## 2. What Data & Metrics Will Be Tracked

### A. Visitor & Traffic Metrics (Daily / Weekly / Monthly)
- **Daily Unique Visitors (DAU)** — unique visitors per calendar day (UTC+5)
- **Weekly Unique Visitors (WAU)** — rolling 7-day & ISO-week unique visitors
- **Monthly Unique Visitors (MAU)** — rolling 30-day & calendar-month unique visitors
- **New vs. Returning Visitors** — first-time visitors vs. people coming back
- **Total Page Views** — total public pages viewed per day/week/month
- **Sessions & Avg. Pages per Session** — grouped by 30-minute inactivity window
- **Live Active Visitors** — unique visitors active in the last 5 minutes
- **Peak Activity Hours** — hour-of-day distribution (Maldives time, e.g. 8 PM–11 PM peak)

### B. Key Marketplace Actions (Custom Events)
Tailored specifically to KandiStore's real user journeys:

| Event Name | Trigger Location in Codebase | Extra Metadata Stored | Why It Matters |
| :--- | :--- | :--- | :--- |
| `page_view` | Automatic on public route change (`AnalyticsTracker.jsx`) | `path`, `referrer_host`, `device_type`, `is_pwa` | Core DAU/WAU/MAU & top pages |
| `product_view` | `components/ProductDetails.jsx` (on mount) | `product_id`, `store_id`, `item_code`, `category`, `listing_type` | Most viewed listings & announcements |
| `buy_now_open` | `components/ProductDetails.jsx` ("Buy" button) | `product_id`, `store_id`, `item_code`, `price` | High purchase intent |
| `buy_now_submit` | `components/BuyNowModal.jsx` (successful `/api/buy-now`) | `product_id`, `store_id`, `item_code`, `wants_delivery` | Primary conversion event |
| `viber_click` | `ProductDetails.jsx`, `BuyNowModal.jsx`, `shop/[username]/page.jsx` | `product_id`, `store_id`, `source` | Direct Viber lead (huge in Maldives!) |
| `call_click` | `ProductDetails.jsx`, `shop/[username]/page.jsx` | `product_id`, `store_id`, `source` | Direct phone lead |
| `share_viber` | `ProductDetails.jsx` ("Copy listing to share on Viber") | `product_id`, `store_id`, `item_code` | Organic word-of-mouth virality |
| `copy_item_code` | `ProductDetails.jsx` ("Code: KND-xxx" button) | `product_id`, `store_id`, `item_code` | Buyer referencing an item |
| `copy_bank_account` | `ProductDetails.jsx`, `BuyNowModal.jsx` (BML / MIB copy) | `product_id`, `store_id`, `bank` (`BML` / `MIB`) | Strongest payment intent signal |
| `search` | `app/(public)/shop/page.jsx` (debounced/submitted query) | `query`, `results_count`, `zero_results` | Shows what residents search for (incl. Dhivehi & `KND-` codes) + unmet demand |
| `filter_apply` | `app/(public)/shop/page.jsx` (category / type / business filter) | `category`, `listing_type`, `business_type` | Most popular categories |
| `store_view` | `app/(public)/shop/[username]/page.jsx` | `store_id`, `username` | Storefront popularity |
| `store_follow` | `components/SellerFollowActions.jsx` / `CustomerAlertsContext.jsx` | `store_id`, `action` (`follow` / `unfollow`) | Customer retention per seller |
| `push_enable` | `CustomerAlertsContext.jsx` & `app/store/page.jsx` | `role` (`customer` / `seller`), `store_id` | Push notification adoption |
| `pwa_install` | `components/CustomerAlertsContext.jsx` (`appinstalled` event) | `platform` (`android` / `ios` / `desktop`) | Home Screen app installs |

### C. Necessary Business & Technical Breakdowns
- **Conversion Funnel:** `Site Visit` → `Product Viewed` → `Buyer Intent (Buy Modal / Viber / Call / Bank Copy)` → `Buy Now Submitted`
- **Top Viewed Listings & Best Converting Listings** (Item Code, Name, Seller, Views, Leads, Conversion %)
- **Top Stores Leaderboard** (Store Views, Product Views, Viber/Call Clicks, Buy Now Requests, Followers)
- **Top Search Queries & Zero-Result Searches** (tells you what products/services Kanditheemu needs more sellers for!)
- **Traffic Sources / Referrers:** Direct / Home Screen PWA, Viber, Facebook, Instagram, WhatsApp, Google, Other
- **Device & Platform Breakdown:** Mobile vs. Tablet vs. Desktop; iOS vs. Android vs. Desktop OS; **PWA Standalone Mode vs. Regular Browser**

---

## 3. Privacy, Accuracy & Free-Tier Storage Safety

### Privacy-First (Zero PII)
- **No personal identifiers stored:** We never log buyer names, phone numbers, emails, or raw IP addresses in analytics tables.
- **Anonymous Visitor ID (`ks_vid`):** A random UUID stored in `localStorage` (falls back to a session-scoped ID if storage is disabled). Allows accurate DAU / WAU / MAU and New vs. Returning counts without cookies.
- **Session ID (`ks_sid`):** Stored in `sessionStorage` with a 30-minute inactivity timeout.

### Accuracy Guardrails
- **Exclude internal admin & seller management traffic:** Routes under `/admin/*` and `/store/*` are **not** tracked as public storefront visits (configurable toggle). Optionally skip tracking when the browser belongs to a signed-in Master Admin.
- **Bot & Crawler Filtering:** The `/api/analytics/track` endpoint rejects known bot user-agents (`bot`, `crawler`, `spider`, `headless`, `lighthouse`, `vercel-screenshot`, `facebookexternalhit`, `preview`).
- **Duplicate-View Guard:** Prevents double-counting `product_view` / `page_view` in React Strict Mode or rapid accidental refreshes (dedupes same `session_id + event_name + path` within 5 seconds).
- **Non-Blocking Transport:** Uses `navigator.sendBeacon()` (with `fetch(..., { keepalive: true })` fallback) so tracking **never slows down page loads or button clicks** (like opening Viber or calling a seller).

### Keeping Supabase Free Tier Safe Forever (500 MB Limit)
- Each row in `public.analytics_events` is ~200–300 bytes.
- Even at **2,000 events/day** (~60,000 events/month), 90 days of raw events = **~45 MB** (under 10% of the 500 MB free limit).
- **Two-Layer Storage Strategy:**
  1. `public.analytics_events` — stores detailed raw events for the **last 90 days** (powers live stats, granular funnels, search queries, and top products).
  2. `public.analytics_daily_summary` + `public.analytics_daily_visitors` — stores compact **permanent daily summaries** (DAU, pageviews, action counts, top categories, device splits) so **All-Time & Year-over-Year Monthly charts stay forever** using < **2 MB/year**.
- **Automatic Cleanup:** A lightweight SQL function `public.srv_rollup_and_prune_analytics(p_retain_days int DEFAULT 90)` rolls up completed days into `analytics_daily_summary` and prunes raw events older than 90 days. Can be triggered automatically once per day from the admin API (no paid cron service needed!) or via `pg_cron` if enabled.

---

## 4. Database Schema & Security Design (Supabase)

Follows KandiStore's strict Supabase security architecture:
- **RLS enabled on every `public` table.**
- **Zero direct `anon` or `authenticated` `INSERT`/`SELECT`/`UPDATE`/`DELETE` policies** on analytics tables (prevents fake spam writes directly against Supabase REST API and protects analytics privacy).
- **All writes** go through `POST /api/analytics/track` using `createAdminSupabase()` (`SUPABASE_SERVICE_ROLE_KEY`) after strict payload validation, bot checks, and rate limiting.
- **All Master Admin reads** go through `GET /api/admin/analytics` after `verifyMasterAdmin()` checks the verified session against `private.master_admins`.
- **All SQL functions** use `SECURITY DEFINER`, `SET search_path = ''`, and are locked to `service_role` only (`REVOKE ALL ... FROM PUBLIC, anon, authenticated; GRANT EXECUTE ... TO service_role;`).

### Proposed Migration: `supabase/migrations/<timestamp>_analytics.sql`

```sql
-- =============================================================================
-- KandiStore First-Party Analytics Schema (RLS-Locked, Service-Role Managed)
-- =============================================================================

-- 1. Raw Events Table (Rolling 90-day detailed event log)
CREATE TABLE IF NOT EXISTS public.analytics_events (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    created_at timestamptz NOT NULL DEFAULT now(),
    day_mvt date NOT NULL DEFAULT ((now() AT TIME ZONE 'Indian/Maldives')::date),
    event_name text NOT NULL CHECK (event_name IN (
        'page_view',
        'product_view',
        'buy_now_open',
        'buy_now_submit',
        'viber_click',
        'call_click',
        'share_viber',
        'copy_item_code',
        'copy_bank_account',
        'search',
        'filter_apply',
        'store_view',
        'store_follow',
        'push_enable',
        'pwa_install'
    )),
    visitor_id text NOT NULL CHECK (char_length(visitor_id) BETWEEN 8 AND 64),
    session_id text NOT NULL CHECK (char_length(session_id) BETWEEN 8 AND 64),
    is_new_visitor boolean NOT NULL DEFAULT false,
    path text NOT NULL CHECK (char_length(path) <= 255),
    referrer_host text CHECK (referrer_host IS NULL OR char_length(referrer_host) <= 120),
    device_type text NOT NULL DEFAULT 'mobile' CHECK (device_type IN ('mobile', 'tablet', 'desktop')),
    os_family text CHECK (os_family IS NULL OR char_length(os_family) <= 32),
    is_pwa boolean NOT NULL DEFAULT false,
    product_id text,
    store_id text,
    category text,
    meta jsonb NOT NULL DEFAULT '{}'::jsonb
);

ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;
-- Intentionally NO anon/authenticated policies: only server-side service_role accesses this table.

-- Indexes for fast time-range, funnel, product, store & unique visitor queries
CREATE INDEX IF NOT EXISTS idx_analytics_events_day_mvt
    ON public.analytics_events (day_mvt DESC, event_name);
CREATE INDEX IF NOT EXISTS idx_analytics_events_created_at
    ON public.analytics_events (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_events_visitor_day
    ON public.analytics_events (day_mvt, visitor_id);
CREATE INDEX IF NOT EXISTS idx_analytics_events_product_id
    ON public.analytics_events (product_id, day_mvt DESC)
    WHERE product_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_analytics_events_store_id
    ON public.analytics_events (store_id, day_mvt DESC)
    WHERE store_id IS NOT NULL;

-- 2. Permanent Daily Rollup Table (Tiny footprint — kept forever for YoY / All-Time trends)
CREATE TABLE IF NOT EXISTS public.analytics_daily_summary (
    day_mvt date PRIMARY KEY,
    unique_visitors integer NOT NULL DEFAULT 0,
    new_visitors integer NOT NULL DEFAULT 0,
    returning_visitors integer NOT NULL DEFAULT 0,
    sessions integer NOT NULL DEFAULT 0,
    page_views integer NOT NULL DEFAULT 0,
    product_views integer NOT NULL DEFAULT 0,
    buy_now_opens integer NOT NULL DEFAULT 0,
    buy_now_submits integer NOT NULL DEFAULT 0,
    viber_clicks integer NOT NULL DEFAULT 0,
    call_clicks integer NOT NULL DEFAULT 0,
    share_viber_clicks integer NOT NULL DEFAULT 0,
    copy_code_clicks integer NOT NULL DEFAULT 0,
    copy_bank_clicks integer NOT NULL DEFAULT 0,
    searches integer NOT NULL DEFAULT 0,
    store_views integer NOT NULL DEFAULT 0,
    store_follows integer NOT NULL DEFAULT 0,
    push_enables integer NOT NULL DEFAULT 0,
    pwa_installs integer NOT NULL DEFAULT 0,
    mobile_views integer NOT NULL DEFAULT 0,
    desktop_views integer NOT NULL DEFAULT 0,
    pwa_views integer NOT NULL DEFAULT 0,
    updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.analytics_daily_summary ENABLE ROW LEVEL SECURITY;

-- 3. Service-Role RPC: Roll up completed days & prune raw events older than 90 days
CREATE OR REPLACE FUNCTION public.srv_rollup_and_prune_analytics(p_retain_days integer DEFAULT 90)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_today_mvt date := (now() AT TIME ZONE 'Indian/Maldives')::date;
    v_deleted integer := 0;
BEGIN
    INSERT INTO public.analytics_daily_summary (
        day_mvt, unique_visitors, new_visitors, returning_visitors, sessions,
        page_views, product_views, buy_now_opens, buy_now_submits,
        viber_clicks, call_clicks, share_viber_clicks, copy_code_clicks,
        copy_bank_clicks, searches, store_views, store_follows,
        push_enables, pwa_installs, mobile_views, desktop_views, pwa_views, updated_at
    )
    SELECT
        e.day_mvt,
        COUNT(DISTINCT e.visitor_id)::integer,
        COUNT(DISTINCT e.visitor_id) FILTER (WHERE e.is_new_visitor)::integer,
        COUNT(DISTINCT e.visitor_id) FILTER (WHERE NOT e.is_new_visitor)::integer,
        COUNT(DISTINCT e.session_id)::integer,
        COUNT(*) FILTER (WHERE e.event_name = 'page_view')::integer,
        COUNT(*) FILTER (WHERE e.event_name = 'product_view')::integer,
        COUNT(*) FILTER (WHERE e.event_name = 'buy_now_open')::integer,
        COUNT(*) FILTER (WHERE e.event_name = 'buy_now_submit')::integer,
        COUNT(*) FILTER (WHERE e.event_name = 'viber_click')::integer,
        COUNT(*) FILTER (WHERE e.event_name = 'call_click')::integer,
        COUNT(*) FILTER (WHERE e.event_name = 'share_viber')::integer,
        COUNT(*) FILTER (WHERE e.event_name = 'copy_item_code')::integer,
        COUNT(*) FILTER (WHERE e.event_name = 'copy_bank_account')::integer,
        COUNT(*) FILTER (WHERE e.event_name = 'search')::integer,
        COUNT(*) FILTER (WHERE e.event_name = 'store_view')::integer,
        COUNT(*) FILTER (WHERE e.event_name = 'store_follow')::integer,
        COUNT(*) FILTER (WHERE e.event_name = 'push_enable')::integer,
        COUNT(*) FILTER (WHERE e.event_name = 'pwa_install')::integer,
        COUNT(*) FILTER (WHERE e.event_name = 'page_view' AND e.device_type IN ('mobile', 'tablet'))::integer,
        COUNT(*) FILTER (WHERE e.event_name = 'page_view' AND e.device_type = 'desktop')::integer,
        COUNT(*) FILTER (WHERE e.event_name = 'page_view' AND e.is_pwa)::integer,
        now()
    FROM public.analytics_events e
    WHERE e.day_mvt < v_today_mvt
    GROUP BY e.day_mvt
    ON CONFLICT (day_mvt) DO UPDATE SET
        unique_visitors = EXCLUDED.unique_visitors,
        new_visitors = EXCLUDED.new_visitors,
        returning_visitors = EXCLUDED.returning_visitors,
        sessions = EXCLUDED.sessions,
        page_views = EXCLUDED.page_views,
        product_views = EXCLUDED.product_views,
        buy_now_opens = EXCLUDED.buy_now_opens,
        buy_now_submits = EXCLUDED.buy_now_submits,
        viber_clicks = EXCLUDED.viber_clicks,
        call_clicks = EXCLUDED.call_clicks,
        share_viber_clicks = EXCLUDED.share_viber_clicks,
        copy_code_clicks = EXCLUDED.copy_code_clicks,
        copy_bank_clicks = EXCLUDED.copy_bank_clicks,
        searches = EXCLUDED.searches,
        store_views = EXCLUDED.store_views,
        store_follows = EXCLUDED.store_follows,
        push_enables = EXCLUDED.push_enables,
        pwa_installs = EXCLUDED.pwa_installs,
        mobile_views = EXCLUDED.mobile_views,
        desktop_views = EXCLUDED.desktop_views,
        pwa_views = EXCLUDED.pwa_views,
        updated_at = now();

    DELETE FROM public.analytics_events
    WHERE day_mvt < (v_today_mvt - GREATEST(p_retain_days, 7));

    GET DIAGNOSTICS v_deleted = ROW_COUNT;
    RETURN v_deleted;
END;
$$;

REVOKE ALL ON FUNCTION public.srv_rollup_and_prune_analytics(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.srv_rollup_and_prune_analytics(integer) TO service_role;
```

> **Note:** We will also create dedicated `srv_get_admin_analytics(p_days integer)` (and optionally `srv_get_store_analytics(p_store_id text, p_days integer)`) SQL RPC functions inside the migration so PostgreSQL performs all `COUNT(DISTINCT visitor_id)`, grouping, funnel aggregation, top products, top stores, top searches, and peak hours in **one fast database roundtrip** instead of downloading raw rows into Node.js!

---

## 5. Exact Implementation Blueprint (Files to Create & Update)

### New Files to Create

1. **`supabase/migrations/<timestamp>_analytics.sql`**
   - Creates `analytics_events`, `analytics_daily_summary`, indexes, RLS, `srv_rollup_and_prune_analytics`, `srv_get_admin_analytics`, and (optional) `srv_get_store_analytics`.
2. **`lib/analytics.js`**
   - Lightweight client utility (< 3 KB, zero dependencies):
     - Manages anonymous `ks_vid` (`localStorage`) and `ks_sid` (`sessionStorage`, 30-min rolling expiry).
     - Detects `deviceType` (`mobile` / `tablet` / `desktop`), `osFamily` (`iOS` / `Android` / `Windows` / `macOS` / `Other`), `isPwa` (`window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone`), and clean `referrerHost` (ignoring same-origin referrals).
     - Exports `trackEvent(eventName, { productId, storeId, category, meta, path })`.
     - Automatically skips `/admin*` and `/store*` paths (unless explicitly tracked, e.g., `push_enable` for seller).
     - Deduplicates rapid identical events in memory (5s window).
     - Sends payload using `navigator.sendBeacon("/api/analytics/track", blob)` with `fetch(..., { keepalive: true })` fallback—100% non-blocking and silent on network failures.
3. **`components/AnalyticsTracker.jsx`**
   - Client component mounted in `app/(public)/layout.jsx` (wrapped in `<Suspense fallback={null}>`).
   - Automatically fires `page_view` whenever `usePathname()` changes on public storefront pages.
   - Listens once for the browser `appinstalled` event to fire `pwa_install`.
4. **`app/api/analytics/track/route.js`**
   - `POST` endpoint accepting a validated JSON event payload.
   - Checks `User-Agent` to ignore bots/crawlers/preview scrapers.
   - Validates `event_name` against the strict allowlist, caps string lengths and `meta` JSON size (< 1 KB), and ensures zero PII fields are accepted.
   - Lightweight per-IP / per-visitor burst rate limit to prevent abuse.
   - Inserts into `public.analytics_events` via `createAdminSupabase()`.
   - Returns `204 No Content` immediately.
5. **`app/api/admin/analytics/route.js`**
   - `GET /api/admin/analytics?range=today|7d|30d|90d|all`
   - Calls `verifyMasterAdmin()` first (returns `401`/`403` for non-admins).
   - Calls `adminSupabase.rpc("srv_get_admin_analytics", ...)` to fetch:
     - **Headline KPIs:** Visitors Today (DAU), This Week (WAU), This Month (MAU), Total Page Views, Active Now (last 5 min), New vs. Returning %, plus % delta vs. previous equivalent period.
     - **Time Series:** Daily, Weekly, and Monthly trend arrays for Recharts.
     - **Action Totals & Funnel:** Visits → Product Views → High-Intent Actions (Buy Modal + Viber + Call + Bank Copy) → Buy Now Submitted.
     - **Top 10 Products** (joined with `products` for name, item code, price, image).
     - **Top 10 Stores** (joined with `stores` for name, username, logo, follower count).
     - **Top Search Queries** + **Top Zero-Result Searches**.
     - **Traffic Sources (Referrers)**, **Device/OS/PWA Split**, and **Peak Hours (00:00–23:00 MVT)**.
   - Opportunistically runs `srv_rollup_and_prune_analytics(90)` if yesterday hasn't been rolled up yet (keeps database automatically maintained with zero paid cron jobs!).
6. **`components/admin/AdminAnalyticsSection.jsx`**
   - Reusable, self-contained **Website Analytics** section embedded directly inside the Master Admin Overview page (`app/admin/page.jsx`) so you see DAU/WAU/MAU, the visitor trend chart, top buyer actions, top listings, and top searches immediately when you open `/admin` (detailed layout in **Section 6** below).
7. **`app/admin/analytics/page.jsx`**
   - Dedicated full-screen **Master Admin Analytics Deep-Dive** page (linked from the new `/admin` section's **"Full Report →"** button and from `AdminSidebar.jsx`) for extended tables, peak hours, traffic sources, device/PWA splits, CSV export, and the "Ignore my device" toggle.

### Existing Files to Update

1. **`app/(public)/layout.jsx`** — Mount `<AnalyticsTracker />`.
2. **`app/admin/page.jsx`** — Embed `<AdminAnalyticsSection />` as a dedicated new section right below the 2×2 Marketplace Stats Grid (and add a quick "Analytics" shortcut in the header).
3. **`components/admin/AdminSidebar.jsx`** — Add `{ name: "Analytics", shortName: "Analytics", href: "/admin/analytics", Icon: BarChart3 }` and update mobile bottom nav grid from `grid-cols-3` to `grid-cols-4`.
4. **Action Tracking Hooks (1-line non-blocking calls):**
   - `components/ProductDetails.jsx` → `product_view`, `buy_now_open`, `viber_click`, `call_click`, `share_viber`, `copy_item_code`, `copy_bank_account`
   - `components/BuyNowModal.jsx` → `buy_now_submit`, `viber_click`, `copy_bank_account`
   - `app/(public)/shop/page.jsx` → `search` (with `resultsCount` & `zeroResults`), `filter_apply`
   - `app/(public)/shop/[username]/page.jsx` → `store_view`, `viber_click`, `call_click`
   - `components/CustomerAlertsContext.jsx` → `store_follow`, `push_enable`
   - `app/store/page.jsx` → `push_enable` (seller role)

### Optional Phase 2: Seller Mini-Insights (Inside `/store`)
- **`app/api/store/analytics/route.js`** — Authenticated via `supabase.auth.getUser()`, verifies the caller owns `store_id`, returns only *their* store's 7d/30d stats.
- **`app/store/page.jsx`** — Adds a compact "Your Store This Week" card showing:
  - Total Listing Views (7d / 30d)
  - Viber & Call Taps
  - Buy Now Requests
  - Most Viewed Item

---

## 6. New "Website Analytics" Section on the Master Admin Page (`/admin`)

Yes — analytics will be **front and center directly on the Master Admin Overview page (`app/admin/page.jsx`)** via a new modular component (`components/admin/AdminAnalyticsSection.jsx`), so you don't even have to click away to see how KandiStore is performing.

### Placement in `app/admin/page.jsx`

```text
Master Admin Overview (/admin)
├── 1. Header ("Master Admin Overview" + All Sellers / Admins / Analytics buttons)
├── 2. Marketplace 2x2 Stats Grid (Active Sellers, Total Listings, Active Items, Banned Sellers)
├── 3. ★ NEW: Website Analytics Section (<AdminAnalyticsSection />) ★
│      ├── Section Header: "Website Analytics" + Live "X active now" pill + [Today | 7D | 30D | 90D] tabs + "Full Report →" link
│      ├── Visitor KPI Row (2x2 mobile / 4-col desktop):
│      │     • Visitors Today (DAU + % vs yesterday)
│      │     • Weekly Visitors (WAU — 7d + % vs prev 7d)
│      │     • Monthly Visitors (MAU — 30d + % vs prev 30d)
│      │     • Page Views (selected range + New vs Returning split)
│      ├── Visitors & Views Trend Chart (Recharts AreaChart, Daily / Weekly / Monthly toggle)
│      └── Two-Column Action & Highlights Strip:
│            • Left: Key Buyer Actions (Product Views, Buy Now Opened, Buy Now Sent, Viber Clicks, Call Clicks, Bank Copied, Shares, Searches)
│            • Right: Top 3 Most Viewed Listings (with Item Code) + Top 3 Search Queries (flagging 0-result searches)
├── 4. Buy Now Activity Summary Strip
└── 5. Recent Sellers + Latest Listings (2-column lists)
```

### Section Design & UX Details
- **Non-Blocking Independent Fetch:** `<AdminAnalyticsSection />` fetches `GET /api/admin/analytics?range=7d` asynchronously with a clean skeleton loader so the existing Master Admin stats, sellers, and listings render instantaneously.
- **Zero-Data & Error States:** Shows a friendly *"Analytics is active — visitor metrics will appear here as residents browse KandiStore"* card on day 1, and a compact retry button if a request fails.
- **Mobile-First & Dark-Mode Ready:** Uses KandiStore's exact `bg-white border border-slate-200 rounded-xl` cards, `emerald-700` accents, and responsive Recharts container (`h-[220px] sm:h-[260px]`) so it looks great on both phone and desktop.
- **One-Tap Deep Dive (`/admin/analytics`):** Clicking **"Full Report →"** (or the new **"Analytics"** tab in `AdminSidebar`) opens the full analytics page with Top 10 Products, Top 10 Stores, complete Conversion Funnel, Peak Hours (Maldives time), Traffic Sources (Viber / Direct / PWA / Social), Device & OS breakdown, CSV export, and an **"Ignore my device"** toggle.

---

## 7. Optional Free Third-Party Add-Ons (Choose Any if Desired)

You do **not** need these for the core analytics system above to work—they are purely optional free extras:

### Option A: Vercel Web Analytics + Speed Insights (\$0 on Vercel Hobby Plan)
- **What it adds:** Edge-level pageview sanity check, country breakdown, and Core Web Vitals (page speed on Maldives mobile networks).
- **How to set up (2 minutes):**
  1. In Vercel Dashboard → Project `KandiStore` → **Analytics** tab → click **Enable** (Hobby plan: 50k events/mo free).
  2. Install packages: `npm install @vercel/analytics @vercel/speed-insights`
  3. Render `<Analytics />` and `<SpeedInsights />` inside `app/layout.jsx`.

### Option B: Microsoft Clarity (\$0 Forever — Unlimited)
- **What it adds:** Visual click/tap heatmaps and anonymous session recordings so you can see where Kanditheemu mobile shoppers tap, scroll, or get confused.
- **How to set up (3 minutes):**
  1. Create a free project at [clarity.microsoft.com](https://clarity.microsoft.com) for `kandistore.atolldesk.com` and copy your Project ID.
  2. Add `NEXT_PUBLIC_CLARITY_PROJECT_ID="your-id"` to `.env.local` and Vercel Environment Variables.
  3. Inject the Clarity `<Script strategy="afterInteractive">` inside `app/(public)/layout.jsx` (only loads when env var is set and path is public).

### Option C: Google Analytics 4 (GA4) (\$0 Forever)
- **What it adds:** Google Search Console integration and standard GA4 reporting if you ever run paid ads or SEO campaigns.
- **How to set up (3 minutes):**
  1. Create a GA4 Property at [analytics.google.com](https://analytics.google.com) → Web Data Stream → copy Measurement ID (`G-XXXXXXXXXX`).
  2. Add `NEXT_PUBLIC_GA_MEASUREMENT_ID="G-XXXXXXXXXX"` to `.env.local` and Vercel Environment Variables.
  3. Install `@next/third-parties` and render `<GoogleAnalytics gaId={...} />` in `app/(public)/layout.jsx`, and forward custom events from `lib/analytics.js` via `window.gtag?.("event", ...)`.

---

## 8. Step-by-Step Implementation Checklist (For When You Ask Me to Build It)

When you say **"Set up the analytics from `analytics-plan.md`"**, I will execute these steps in order:

- [x] **Step 1 — Database Migration & Security Audit:** Create and apply `supabase/migrations/<timestamp>_analytics.sql` (tables, indexes, strict RLS, `srv_get_admin_analytics`, `srv_rollup_and_prune_analytics`). Verify zero direct client read/write access.
- [x] **Step 2 — Ingestion & Aggregation APIs:** Build `app/api/analytics/track/route.js` (bot filtering, allowlist validation, rate limit) and `app/api/admin/analytics/route.js` (protected by `verifyMasterAdmin()`).
- [x] **Step 3 — Client Tracker & Action Hooks:** Build `lib/analytics.js` and `components/AnalyticsTracker.jsx`, mount in `app/(public)/layout.jsx`, and wire non-blocking `trackEvent()` calls into product views, Buy Now, Viber, Call, Share, Copy Code/Bank, Search, Filters, Store views, Follow, Push, and PWA install.
- [x] **Step 4 — New Website Analytics Section on Master Admin Page (`/admin`) + Full Report Page (`/admin/analytics`):** Build `components/admin/AdminAnalyticsSection.jsx` and embed it directly into `app/admin/page.jsx` (DAU/WAU/MAU cards, Recharts trend chart, buyer actions, top listings & top searches). Build the full deep-dive `/admin/analytics` page (top 10 tables, funnel, traffic sources, device/PWA split, peak hours, CSV export) and add the Analytics tab to `AdminSidebar.jsx`.
- [x] **Step 5 — (Optional) Seller Insights Card:** Add `/api/store/analytics` and a compact weekly views/leads summary card on `/store`.
- [ ] **Step 6 — (Optional) Free Companion Add-On:** Enable Vercel Web Analytics, Microsoft Clarity, or GA4 if you want one alongside the built-in dashboard.
- [x] **Step 7 — Verification & Testing:** Test event ingestion, deduplication, bot filtering, Master Admin auth checks (`401`/`403` for non-admins), responsive mobile & dark-mode layout, and build verification (`npm run build`).
- [x] **Step 8 — Deploy:** Commit changes and deploy to Vercel production (`vercel --prod`).

---

## 9. Quick Preferences to Confirm Before I Start Building

Whenever you're ready for me to set this up, just let me know your preferences on these 3 quick items (or say *"use the defaults"*):

1. **Seller Insights in `/store`?**
   - *Default: Yes* — give each seller a simple "Views & Contact Clicks (Last 7/30 Days)" card on their own dashboard.
2. **Any Optional Third-Party Add-on Alongside Built-In Analytics?**
   - *Default: Built-in Supabase Analytics only* (cleanest, 0 extra accounts), or tell me if you also want **Vercel Web Analytics**, **Microsoft Clarity**, or **Google Analytics 4**.
3. **Exclude Your Own Master Admin Visits?**
   - *Default: Yes* — automatically ignore visits from `/admin/*`, `/store/*`, and optionally provide a one-click *"Ignore my device"* toggle in `/admin/analytics` so your own testing doesn't inflate visitor counts.
