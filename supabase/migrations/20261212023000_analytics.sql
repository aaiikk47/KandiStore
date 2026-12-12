-- =============================================================================
-- KandiStore First-Party Analytics Schema, RLS & Service-Role RPCs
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
    product_id text CHECK (product_id IS NULL OR char_length(product_id) <= 64),
    store_id text CHECK (store_id IS NULL OR char_length(store_id) <= 64),
    category text CHECK (category IS NULL OR char_length(category) <= 80),
    meta jsonb NOT NULL DEFAULT '{}'::jsonb
);

ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;
-- Strictly locked: zero anon/authenticated policies. All writes/reads via service_role APIs.

CREATE INDEX IF NOT EXISTS idx_analytics_events_day_event
    ON public.analytics_events (day_mvt DESC, event_name);
CREATE INDEX IF NOT EXISTS idx_analytics_events_created_at
    ON public.analytics_events (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_events_visitor_day
    ON public.analytics_events (day_mvt, visitor_id);
CREATE INDEX IF NOT EXISTS idx_analytics_events_product_day
    ON public.analytics_events (product_id, day_mvt DESC)
    WHERE product_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_analytics_events_store_day
    ON public.analytics_events (store_id, day_mvt DESC)
    WHERE store_id IS NOT NULL;

-- 2. Permanent Daily Rollup Table (Tiny footprint — kept forever for All-Time & Monthly trends)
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

-- 3. Service-Role RPC: Roll up completed days & prune raw events older than p_retain_days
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
        COUNT(*) FILTER (WHERE e.event_name = 'store_follow' AND COALESCE(e.meta->>'action', 'follow') = 'follow')::integer,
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
    WHERE day_mvt < (v_today_mvt - GREATEST(COALESCE(p_retain_days, 90), 7));

    GET DIAGNOSTICS v_deleted = ROW_COUNT;
    RETURN v_deleted;
END;
$$;

-- 4. Service-Role RPC: Full Master Admin Analytics Overview
CREATE OR REPLACE FUNCTION public.srv_get_admin_analytics(p_range text DEFAULT '7d')
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_today date := (now() AT TIME ZONE 'Indian/Maldives')::date;
    v_days integer;
    v_start date;
    v_prev_start date;
    v_prev_end date;
    v_earliest date;

    v_active_now integer := 0;
    v_visitors_today integer := 0;
    v_visitors_yesterday integer := 0;
    v_visitors_week integer := 0;
    v_visitors_prev_week integer := 0;
    v_visitors_month integer := 0;
    v_visitors_prev_month integer := 0;

    v_range_visitors integer := 0;
    v_range_new_visitors integer := 0;
    v_range_returning_visitors integer := 0;
    v_range_page_views integer := 0;
    v_range_prev_page_views integer := 0;
    v_range_sessions integer := 0;

    v_daily_series jsonb;
    v_weekly_series jsonb;
    v_monthly_series jsonb;
    v_actions jsonb;
    v_funnel jsonb;
    v_top_products jsonb;
    v_top_stores jsonb;
    v_top_searches jsonb;
    v_zero_searches jsonb;
    v_top_pages jsonb;
    v_referrers jsonb;
    v_devices jsonb;
    v_peak_hours jsonb;
BEGIN
    IF p_range = 'today' THEN
        v_days := 1;
        v_start := v_today;
    ELSIF p_range = '30d' THEN
        v_days := 30;
        v_start := v_today - 29;
    ELSIF p_range = '90d' THEN
        v_days := 90;
        v_start := v_today - 89;
    ELSIF p_range = 'all' THEN
        SELECT LEAST(
            COALESCE((SELECT MIN(day_mvt) FROM public.analytics_daily_summary), v_today),
            COALESCE((SELECT MIN(day_mvt) FROM public.analytics_events), v_today)
        ) INTO v_earliest;
        v_start := LEAST(v_earliest, v_today - 29);
        v_days := GREATEST(1, (v_today - v_start) + 1);
    ELSE
        p_range := '7d';
        v_days := 7;
        v_start := v_today - 6;
    END IF;

    v_prev_end := v_start - 1;
    v_prev_start := v_prev_end - (v_days - 1);

    -- Active now (last 5 minutes)
    SELECT COUNT(DISTINCT visitor_id)::integer
    INTO v_active_now
    FROM public.analytics_events
    WHERE created_at >= (now() - interval '5 minutes');

    -- DAU / Yesterday
    SELECT
        COUNT(DISTINCT visitor_id) FILTER (WHERE day_mvt = v_today)::integer,
        COUNT(DISTINCT visitor_id) FILTER (WHERE day_mvt = v_today - 1)::integer
    INTO v_visitors_today, v_visitors_yesterday
    FROM public.analytics_events
    WHERE day_mvt >= v_today - 1;

    -- WAU (7d) vs Previous 7d
    SELECT
        COUNT(DISTINCT visitor_id) FILTER (WHERE day_mvt >= v_today - 6)::integer,
        COUNT(DISTINCT visitor_id) FILTER (WHERE day_mvt BETWEEN v_today - 13 AND v_today - 7)::integer
    INTO v_visitors_week, v_visitors_prev_week
    FROM public.analytics_events
    WHERE day_mvt >= v_today - 13;

    -- MAU (30d) vs Previous 30d
    SELECT
        COUNT(DISTINCT visitor_id) FILTER (WHERE day_mvt >= v_today - 29)::integer,
        COUNT(DISTINCT visitor_id) FILTER (WHERE day_mvt BETWEEN v_today - 59 AND v_today - 30)::integer
    INTO v_visitors_month, v_visitors_prev_month
    FROM public.analytics_events
    WHERE day_mvt >= v_today - 59;

    -- Selected range headline numbers
    SELECT
        COUNT(DISTINCT visitor_id)::integer,
        COUNT(DISTINCT visitor_id) FILTER (WHERE is_new_visitor)::integer,
        COUNT(DISTINCT visitor_id) FILTER (WHERE NOT is_new_visitor)::integer,
        COUNT(*) FILTER (WHERE event_name = 'page_view')::integer,
        COUNT(DISTINCT session_id)::integer
    INTO
        v_range_visitors,
        v_range_new_visitors,
        v_range_returning_visitors,
        v_range_page_views,
        v_range_sessions
    FROM public.analytics_events
    WHERE day_mvt BETWEEN v_start AND v_today;

    SELECT COUNT(*) FILTER (WHERE event_name = 'page_view')::integer
    INTO v_range_prev_page_views
    FROM public.analytics_events
    WHERE day_mvt BETWEEN v_prev_start AND v_prev_end;

    -- Daily series (combines permanent rollup + live events for accuracy across any range)
    WITH raw_by_day AS (
        SELECT
            day_mvt,
            COUNT(DISTINCT visitor_id)::integer AS visitors,
            COUNT(DISTINCT visitor_id) FILTER (WHERE is_new_visitor)::integer AS new_visitors,
            COUNT(DISTINCT visitor_id) FILTER (WHERE NOT is_new_visitor)::integer AS returning_visitors,
            COUNT(*) FILTER (WHERE event_name = 'page_view')::integer AS page_views,
            COUNT(*) FILTER (WHERE event_name IN (
                'buy_now_open', 'buy_now_submit', 'viber_click', 'call_click',
                'share_viber', 'copy_item_code', 'copy_bank_account', 'store_follow'
            ))::integer AS actions
        FROM public.analytics_events
        WHERE day_mvt BETWEEN v_start AND v_today
        GROUP BY day_mvt
    ),
    days AS (
        SELECT generate_series(
            CASE WHEN p_range = 'today' THEN v_today - 6 ELSE v_start END,
            v_today,
            interval '1 day'
        )::date AS d
    )
    SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
            'date', to_char(days.d, 'YYYY-MM-DD'),
            'label', to_char(days.d, 'Mon DD'),
            'visitors', COALESCE(r.visitors, s.unique_visitors, 0),
            'newVisitors', COALESCE(r.new_visitors, s.new_visitors, 0),
            'returningVisitors', COALESCE(r.returning_visitors, s.returning_visitors, 0),
            'pageViews', COALESCE(r.page_views, s.page_views, 0),
            'actions', COALESCE(
                r.actions,
                COALESCE(s.buy_now_opens, 0) + COALESCE(s.buy_now_submits, 0) +
                COALESCE(s.viber_clicks, 0) + COALESCE(s.call_clicks, 0) +
                COALESCE(s.share_viber_clicks, 0) + COALESCE(s.copy_code_clicks, 0) +
                COALESCE(s.copy_bank_clicks, 0) + COALESCE(s.store_follows, 0),
                0
            )
        ) ORDER BY days.d ASC
    ), '[]'::jsonb)
    INTO v_daily_series
    FROM days
    LEFT JOIN raw_by_day r ON r.day_mvt = days.d
    LEFT JOIN public.analytics_daily_summary s ON s.day_mvt = days.d;

    -- Weekly series (last 12 weeks)
    WITH weeks AS (
        SELECT generate_series(
            date_trunc('week', (v_today - 77)::timestamp)::date,
            date_trunc('week', v_today::timestamp)::date,
            interval '1 week'
        )::date AS wk
    ),
    raw_weeks AS (
        SELECT
            date_trunc('week', day_mvt::timestamp)::date AS wk,
            COUNT(DISTINCT visitor_id)::integer AS visitors,
            COUNT(*) FILTER (WHERE event_name = 'page_view')::integer AS page_views,
            COUNT(*) FILTER (WHERE event_name IN (
                'buy_now_open', 'buy_now_submit', 'viber_click', 'call_click',
                'share_viber', 'copy_item_code', 'copy_bank_account', 'store_follow'
            ))::integer AS actions
        FROM public.analytics_events
        WHERE day_mvt >= (v_today - 84)
        GROUP BY 1
    )
    SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
            'date', to_char(w.wk, 'YYYY-MM-DD'),
            'label', 'Wk ' || to_char(w.wk, 'Mon DD'),
            'visitors', COALESCE(rw.visitors, 0),
            'pageViews', COALESCE(rw.page_views, 0),
            'actions', COALESCE(rw.actions, 0)
        ) ORDER BY w.wk ASC
    ), '[]'::jsonb)
    INTO v_weekly_series
    FROM weeks w
    LEFT JOIN raw_weeks rw ON rw.wk = w.wk;

    -- Monthly series (last 12 months, blending summary + live events)
    WITH months AS (
        SELECT generate_series(
            date_trunc('month', (v_today - interval '11 months')::timestamp)::date,
            date_trunc('month', v_today::timestamp)::date,
            interval '1 month'
        )::date AS mo
    ),
    combined_days AS (
        SELECT
            d.day_mvt,
            COALESCE(r.visitors, s.unique_visitors, 0) AS visitors,
            COALESCE(r.page_views, s.page_views, 0) AS page_views,
            COALESCE(
                r.actions,
                COALESCE(s.buy_now_opens, 0) + COALESCE(s.buy_now_submits, 0) +
                COALESCE(s.viber_clicks, 0) + COALESCE(s.call_clicks, 0) +
                COALESCE(s.share_viber_clicks, 0) + COALESCE(s.copy_code_clicks, 0) +
                COALESCE(s.copy_bank_clicks, 0) + COALESCE(s.store_follows, 0),
                0
            ) AS actions
        FROM (
            SELECT day_mvt FROM public.analytics_daily_summary
            UNION
            SELECT DISTINCT day_mvt FROM public.analytics_events
        ) d
        LEFT JOIN (
            SELECT
                day_mvt,
                COUNT(DISTINCT visitor_id)::integer AS visitors,
                COUNT(*) FILTER (WHERE event_name = 'page_view')::integer AS page_views,
                COUNT(*) FILTER (WHERE event_name IN (
                    'buy_now_open', 'buy_now_submit', 'viber_click', 'call_click',
                    'share_viber', 'copy_item_code', 'copy_bank_account', 'store_follow'
                ))::integer AS actions
            FROM public.analytics_events
            GROUP BY day_mvt
        ) r ON r.day_mvt = d.day_mvt
        LEFT JOIN public.analytics_daily_summary s ON s.day_mvt = d.day_mvt
    ),
    raw_monthly_uniques AS (
        SELECT
            date_trunc('month', day_mvt::timestamp)::date AS mo,
            COUNT(DISTINCT visitor_id)::integer AS unique_visitors
        FROM public.analytics_events
        GROUP BY 1
    ),
    agg_months AS (
        SELECT
            date_trunc('month', day_mvt::timestamp)::date AS mo,
            SUM(visitors)::integer AS summed_daily_visitors,
            SUM(page_views)::integer AS page_views,
            SUM(actions)::integer AS actions
        FROM combined_days
        GROUP BY 1
    )
    SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
            'date', to_char(m.mo, 'YYYY-MM'),
            'label', to_char(m.mo, 'Mon YY'),
            'visitors', COALESCE(rmu.unique_visitors, am.summed_daily_visitors, 0),
            'pageViews', COALESCE(am.page_views, 0),
            'actions', COALESCE(am.actions, 0)
        ) ORDER BY m.mo ASC
    ), '[]'::jsonb)
    INTO v_monthly_series
    FROM months m
    LEFT JOIN agg_months am ON am.mo = m.mo
    LEFT JOIN raw_monthly_uniques rmu ON rmu.mo = m.mo;

    -- Action totals for selected range
    SELECT jsonb_build_object(
        'productViews', COUNT(*) FILTER (WHERE event_name = 'product_view')::integer,
        'buyNowOpens', COUNT(*) FILTER (WHERE event_name = 'buy_now_open')::integer,
        'buyNowSubmits', COUNT(*) FILTER (WHERE event_name = 'buy_now_submit')::integer,
        'viberClicks', COUNT(*) FILTER (WHERE event_name = 'viber_click')::integer,
        'callClicks', COUNT(*) FILTER (WHERE event_name = 'call_click')::integer,
        'shareViber', COUNT(*) FILTER (WHERE event_name = 'share_viber')::integer,
        'copyItemCode', COUNT(*) FILTER (WHERE event_name = 'copy_item_code')::integer,
        'copyBankAccount', COUNT(*) FILTER (WHERE event_name = 'copy_bank_account')::integer,
        'searches', COUNT(*) FILTER (WHERE event_name = 'search')::integer,
        'filters', COUNT(*) FILTER (WHERE event_name = 'filter_apply')::integer,
        'storeViews', COUNT(*) FILTER (WHERE event_name = 'store_view')::integer,
        'storeFollows', COUNT(*) FILTER (WHERE event_name = 'store_follow' AND COALESCE(meta->>'action', 'follow') = 'follow')::integer,
        'pushEnables', COUNT(*) FILTER (WHERE event_name = 'push_enable')::integer,
        'pwaInstalls', COUNT(*) FILTER (WHERE event_name = 'pwa_install')::integer
    )
    INTO v_actions
    FROM public.analytics_events
    WHERE day_mvt BETWEEN v_start AND v_today;

    -- Conversion Funnel (unique visitors at each stage)
    SELECT jsonb_build_object(
        'visits', COUNT(DISTINCT visitor_id) FILTER (WHERE event_name = 'page_view')::integer,
        'productViewers', COUNT(DISTINCT visitor_id) FILTER (WHERE event_name = 'product_view')::integer,
        'highIntent', COUNT(DISTINCT visitor_id) FILTER (WHERE event_name IN (
            'buy_now_open', 'viber_click', 'call_click', 'copy_bank_account', 'buy_now_submit'
        ))::integer,
        'submitted', COUNT(DISTINCT visitor_id) FILTER (WHERE event_name = 'buy_now_submit')::integer
    )
    INTO v_funnel
    FROM public.analytics_events
    WHERE day_mvt BETWEEN v_start AND v_today;

    -- Top 10 Products
    WITH prod_agg AS (
        SELECT
            product_id,
            COUNT(*) FILTER (WHERE event_name = 'product_view')::integer AS views,
            COUNT(*) FILTER (WHERE event_name IN ('buy_now_open', 'viber_click', 'call_click', 'copy_bank_account'))::integer AS leads,
            COUNT(*) FILTER (WHERE event_name = 'buy_now_submit')::integer AS submits
        FROM public.analytics_events
        WHERE day_mvt BETWEEN v_start AND v_today
          AND product_id IS NOT NULL
        GROUP BY product_id
        ORDER BY views DESC, leads DESC
        LIMIT 10
    )
    SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
            'productId', pa.product_id,
            'itemCode', COALESCE(p.item_code, '—'),
            'name', COALESCE(p.name, 'Deleted listing'),
            'price', p.price,
            'listingType', COALESCE(p.listing_type, 'ITEM'),
            'image', COALESCE(p.images[1], NULL),
            'storeName', COALESCE(s.name, ''),
            'views', pa.views,
            'leads', pa.leads,
            'submits', pa.submits
        ) ORDER BY pa.views DESC, pa.leads DESC
    ), '[]'::jsonb)
    INTO v_top_products
    FROM prod_agg pa
    LEFT JOIN public.products p ON p.id::text = pa.product_id
    LEFT JOIN public.stores s ON s.id = p.store_id;

    -- Top 10 Stores
    WITH store_agg AS (
        SELECT
            store_id,
            COUNT(*) FILTER (WHERE event_name = 'store_view')::integer AS store_views,
            COUNT(*) FILTER (WHERE event_name = 'product_view')::integer AS product_views,
            COUNT(*) FILTER (WHERE event_name IN ('buy_now_open', 'viber_click', 'call_click', 'copy_bank_account'))::integer AS leads,
            COUNT(*) FILTER (WHERE event_name = 'buy_now_submit')::integer AS submits,
            COUNT(*) FILTER (WHERE event_name = 'store_follow' AND COALESCE(meta->>'action', 'follow') = 'follow')::integer AS follows
        FROM public.analytics_events
        WHERE day_mvt BETWEEN v_start AND v_today
          AND store_id IS NOT NULL
        GROUP BY store_id
        ORDER BY (COUNT(*) FILTER (WHERE event_name = 'product_view') + COUNT(*) FILTER (WHERE event_name = 'store_view')) DESC
        LIMIT 10
    )
    SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
            'storeId', sa.store_id,
            'name', COALESCE(s.name, 'Unknown Seller'),
            'username', COALESCE(s.username, ''),
            'logo', COALESCE(s.logo, '/logo-website-256.png'),
            'storeViews', sa.store_views,
            'productViews', sa.product_views,
            'leads', sa.leads,
            'submits', sa.submits,
            'follows', sa.follows
        ) ORDER BY (sa.product_views + sa.store_views) DESC, sa.leads DESC
    ), '[]'::jsonb)
    INTO v_top_stores
    FROM store_agg sa
    LEFT JOIN public.stores s ON s.id::text = sa.store_id;

    -- Top Search Queries
    WITH search_agg AS (
        SELECT
            lower(trim(meta->>'query')) AS q,
            COUNT(*)::integer AS count,
            COUNT(*) FILTER (WHERE COALESCE((meta->>'zeroResults')::boolean, false))::integer AS zero_count,
            ROUND(AVG(COALESCE((meta->>'resultsCount')::numeric, 0)), 1) AS avg_results
        FROM public.analytics_events
        WHERE day_mvt BETWEEN v_start AND v_today
          AND event_name = 'search'
          AND length(trim(COALESCE(meta->>'query', ''))) >= 1
        GROUP BY 1
        ORDER BY count DESC
        LIMIT 12
    )
    SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
            'query', q,
            'count', count,
            'zeroResultsCount', zero_count,
            'avgResults', avg_results
        ) ORDER BY count DESC
    ), '[]'::jsonb)
    INTO v_top_searches
    FROM search_agg;

    -- Top Zero-Result Searches (unmet demand on the island)
    WITH zero_agg AS (
        SELECT
            lower(trim(meta->>'query')) AS q,
            COUNT(*)::integer AS count
        FROM public.analytics_events
        WHERE day_mvt BETWEEN v_start AND v_today
          AND event_name = 'search'
          AND COALESCE((meta->>'zeroResults')::boolean, false) = true
          AND length(trim(COALESCE(meta->>'query', ''))) >= 1
        GROUP BY 1
        ORDER BY count DESC
        LIMIT 10
    )
    SELECT COALESCE(jsonb_agg(
        jsonb_build_object('query', q, 'count', count) ORDER BY count DESC
    ), '[]'::jsonb)
    INTO v_zero_searches
    FROM zero_agg;

    -- Top Pages
    WITH page_agg AS (
        SELECT
            path,
            COUNT(*)::integer AS views,
            COUNT(DISTINCT visitor_id)::integer AS visitors
        FROM public.analytics_events
        WHERE day_mvt BETWEEN v_start AND v_today
          AND event_name = 'page_view'
        GROUP BY path
        ORDER BY views DESC
        LIMIT 10
    )
    SELECT COALESCE(jsonb_agg(
        jsonb_build_object('path', path, 'views', views, 'visitors', visitors)
        ORDER BY views DESC
    ), '[]'::jsonb)
    INTO v_top_pages
    FROM page_agg;

    -- Traffic Sources / Referrers
    WITH ref_agg AS (
        SELECT
            CASE
                WHEN is_pwa THEN 'Home Screen App (PWA)'
                WHEN referrer_host IS NULL OR referrer_host = '' THEN 'Direct'
                WHEN referrer_host ILIKE '%viber%' THEN 'Viber'
                WHEN referrer_host ILIKE '%facebook%' OR referrer_host ILIKE '%fb.%' OR referrer_host = 'l.facebook.com' OR referrer_host = 'm.facebook.com' THEN 'Facebook'
                WHEN referrer_host ILIKE '%instagram%' THEN 'Instagram'
                WHEN referrer_host ILIKE '%whatsapp%' OR referrer_host = 'wa.me' THEN 'WhatsApp'
                WHEN referrer_host ILIKE '%google.%' THEN 'Google Search'
                WHEN referrer_host ILIKE '%t.me%' OR referrer_host ILIKE '%telegram%' THEN 'Telegram'
                ELSE referrer_host
            END AS source,
            COUNT(DISTINCT visitor_id)::integer AS visitors,
            COUNT(*)::integer AS views
        FROM public.analytics_events
        WHERE day_mvt BETWEEN v_start AND v_today
          AND event_name = 'page_view'
        GROUP BY 1
        ORDER BY visitors DESC, views DESC
        LIMIT 8
    )
    SELECT COALESCE(jsonb_agg(
        jsonb_build_object('source', source, 'visitors', visitors, 'views', views)
        ORDER BY visitors DESC, views DESC
    ), '[]'::jsonb)
    INTO v_referrers
    FROM ref_agg;

    -- Device, PWA & OS breakdown
    WITH os_agg AS (
        SELECT
            COALESCE(NULLIF(os_family, ''), 'Other') AS os,
            COUNT(DISTINCT visitor_id)::integer AS visitors
        FROM public.analytics_events
        WHERE day_mvt BETWEEN v_start AND v_today
          AND event_name = 'page_view'
        GROUP BY 1
        ORDER BY visitors DESC
        LIMIT 6
    )
    SELECT jsonb_build_object(
        'mobile', COUNT(DISTINCT visitor_id) FILTER (WHERE device_type = 'mobile')::integer,
        'tablet', COUNT(DISTINCT visitor_id) FILTER (WHERE device_type = 'tablet')::integer,
        'desktop', COUNT(DISTINCT visitor_id) FILTER (WHERE device_type = 'desktop')::integer,
        'pwa', COUNT(DISTINCT visitor_id) FILTER (WHERE is_pwa)::integer,
        'browser', COUNT(DISTINCT visitor_id) FILTER (WHERE NOT is_pwa)::integer,
        'osBreakdown', COALESCE((SELECT jsonb_agg(jsonb_build_object('os', os, 'visitors', visitors) ORDER BY visitors DESC) FROM os_agg), '[]'::jsonb)
    )
    INTO v_devices
    FROM public.analytics_events
    WHERE day_mvt BETWEEN v_start AND v_today
      AND event_name = 'page_view';

    -- Peak Hours (Maldives Time UTC+5)
    WITH hrs AS (
        SELECT generate_series(0, 23) AS hr
    ),
    hr_agg AS (
        SELECT
            EXTRACT(HOUR FROM (created_at AT TIME ZONE 'Indian/Maldives'))::integer AS hr,
            COUNT(*)::integer AS views,
            COUNT(DISTINCT visitor_id)::integer AS visitors
        FROM public.analytics_events
        WHERE day_mvt BETWEEN v_start AND v_today
          AND event_name = 'page_view'
        GROUP BY 1
    )
    SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
            'hour', hrs.hr,
            'label', lpad(hrs.hr::text, 2, '0') || ':00',
            'views', COALESCE(ha.views, 0),
            'visitors', COALESCE(ha.visitors, 0)
        ) ORDER BY hrs.hr ASC
    ), '[]'::jsonb)
    INTO v_peak_hours
    FROM hrs
    LEFT JOIN hr_agg ha ON ha.hr = hrs.hr;

    RETURN jsonb_build_object(
        'range', p_range,
        'todayMvt', to_char(v_today, 'YYYY-MM-DD'),
        'startDate', to_char(v_start, 'YYYY-MM-DD'),
        'generatedAt', now(),
        'headline', jsonb_build_object(
            'activeNow', v_active_now,
            'visitorsToday', v_visitors_today,
            'visitorsYesterday', v_visitors_yesterday,
            'visitorsTodayDeltaPct', CASE
                WHEN v_visitors_yesterday = 0 THEN CASE WHEN v_visitors_today > 0 THEN 100 ELSE 0 END
                ELSE ROUND(((v_visitors_today - v_visitors_yesterday)::numeric / v_visitors_yesterday) * 100, 1)
            END,
            'visitorsWeek', v_visitors_week,
            'visitorsPrevWeek', v_visitors_prev_week,
            'visitorsWeekDeltaPct', CASE
                WHEN v_visitors_prev_week = 0 THEN CASE WHEN v_visitors_week > 0 THEN 100 ELSE 0 END
                ELSE ROUND(((v_visitors_week - v_visitors_prev_week)::numeric / v_visitors_prev_week) * 100, 1)
            END,
            'visitorsMonth', v_visitors_month,
            'visitorsPrevMonth', v_visitors_prev_month,
            'visitorsMonthDeltaPct', CASE
                WHEN v_visitors_prev_month = 0 THEN CASE WHEN v_visitors_month > 0 THEN 100 ELSE 0 END
                ELSE ROUND(((v_visitors_month - v_visitors_prev_month)::numeric / v_visitors_prev_month) * 100, 1)
            END,
            'rangeVisitors', v_range_visitors,
            'rangeNewVisitors', v_range_new_visitors,
            'rangeReturningVisitors', v_range_returning_visitors,
            'rangePageViews', v_range_page_views,
            'rangePrevPageViews', v_range_prev_page_views,
            'rangePageViewsDeltaPct', CASE
                WHEN v_range_prev_page_views = 0 THEN CASE WHEN v_range_page_views > 0 THEN 100 ELSE 0 END
                ELSE ROUND(((v_range_page_views - v_range_prev_page_views)::numeric / v_range_prev_page_views) * 100, 1)
            END,
            'rangeSessions', v_range_sessions,
            'avgPagesPerSession', CASE
                WHEN v_range_sessions = 0 THEN 0
                ELSE ROUND(v_range_page_views::numeric / v_range_sessions, 1)
            END
        ),
        'dailySeries', v_daily_series,
        'weeklySeries', v_weekly_series,
        'monthlySeries', v_monthly_series,
        'actions', v_actions,
        'funnel', v_funnel,
        'topProducts', v_top_products,
        'topStores', v_top_stores,
        'topSearches', v_top_searches,
        'zeroResultSearches', v_zero_searches,
        'topPages', v_top_pages,
        'referrers', v_referrers,
        'devices', v_devices,
        'peakHours', v_peak_hours
    );
END;
$$;

-- 5. Service-Role RPC: Seller-Scoped Weekly/Monthly Insights (for /store)
CREATE OR REPLACE FUNCTION public.srv_get_store_analytics(p_store_id text, p_days integer DEFAULT 7)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_today date := (now() AT TIME ZONE 'Indian/Maldives')::date;
    v_days integer := LEAST(GREATEST(COALESCE(p_days, 7), 1), 90);
    v_start date := v_today - (v_days - 1);
    v_summary jsonb;
    v_top_products jsonb;
BEGIN
    SELECT jsonb_build_object(
        'productViews', COUNT(*) FILTER (WHERE event_name = 'product_view')::integer,
        'storeViews', COUNT(*) FILTER (WHERE event_name = 'store_view')::integer,
        'uniqueViewers', COUNT(DISTINCT visitor_id) FILTER (WHERE event_name IN ('product_view', 'store_view'))::integer,
        'viberClicks', COUNT(*) FILTER (WHERE event_name = 'viber_click')::integer,
        'callClicks', COUNT(*) FILTER (WHERE event_name = 'call_click')::integer,
        'buyNowOpens', COUNT(*) FILTER (WHERE event_name = 'buy_now_open')::integer,
        'buyNowSubmits', COUNT(*) FILTER (WHERE event_name = 'buy_now_submit')::integer,
        'shares', COUNT(*) FILTER (WHERE event_name = 'share_viber')::integer,
        'bankCopies', COUNT(*) FILTER (WHERE event_name = 'copy_bank_account')::integer,
        'newFollows', COUNT(*) FILTER (WHERE event_name = 'store_follow' AND COALESCE(meta->>'action', 'follow') = 'follow')::integer
    )
    INTO v_summary
    FROM public.analytics_events
    WHERE store_id = p_store_id
      AND day_mvt BETWEEN v_start AND v_today;

    WITH prod_agg AS (
        SELECT
            product_id,
            COUNT(*) FILTER (WHERE event_name = 'product_view')::integer AS views,
            COUNT(*) FILTER (WHERE event_name IN ('buy_now_open', 'viber_click', 'call_click', 'copy_bank_account', 'buy_now_submit'))::integer AS leads
        FROM public.analytics_events
        WHERE store_id = p_store_id
          AND product_id IS NOT NULL
          AND day_mvt BETWEEN v_start AND v_today
        GROUP BY product_id
        ORDER BY views DESC, leads DESC
        LIMIT 3
    )
    SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
            'productId', pa.product_id,
            'itemCode', COALESCE(p.item_code, '—'),
            'name', COALESCE(p.name, 'Listing'),
            'views', pa.views,
            'leads', pa.leads
        ) ORDER BY pa.views DESC, pa.leads DESC
    ), '[]'::jsonb)
    INTO v_top_products
    FROM prod_agg pa
    LEFT JOIN public.products p ON p.id::text = pa.product_id;

    RETURN jsonb_build_object(
        'days', v_days,
        'startDate', to_char(v_start, 'YYYY-MM-DD'),
        'todayMvt', to_char(v_today, 'YYYY-MM-DD'),
        'summary', v_summary,
        'topProducts', v_top_products
    );
END;
$$;

-- Strictly lock execution of all analytics RPCs to service_role ONLY
REVOKE ALL ON FUNCTION public.srv_rollup_and_prune_analytics(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.srv_rollup_and_prune_analytics(integer) TO service_role;

REVOKE ALL ON FUNCTION public.srv_get_admin_analytics(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.srv_get_admin_analytics(text) TO service_role;

REVOKE ALL ON FUNCTION public.srv_get_store_analytics(text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.srv_get_store_analytics(text, integer) TO service_role;
