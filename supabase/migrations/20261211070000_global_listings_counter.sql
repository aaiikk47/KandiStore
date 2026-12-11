-- Track global cumulative listing count so Master Admin Total Listings
-- keeps counting even when listings are later deleted.
CREATE TABLE IF NOT EXISTS public.site_metrics (
    id text PRIMARY KEY,
    total_listings_ever bigint NOT NULL DEFAULT 0,
    updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.site_metrics ENABLE ROW LEVEL SECURITY;

-- Only Master Admins can read global site metrics; no client writes allowed.
DROP POLICY IF EXISTS "Master admins can read site metrics" ON public.site_metrics;
CREATE POLICY "Master admins can read site metrics"
    ON public.site_metrics FOR SELECT
    TO authenticated
    USING (private.is_master_admin());

-- Seed/sync initial row with current product count (never decreases)
INSERT INTO public.site_metrics (id, total_listings_ever)
SELECT 'global', COUNT(*)::bigint FROM public.products
ON CONFLICT (id) DO UPDATE
SET total_listings_ever = GREATEST(public.site_metrics.total_listings_ever, EXCLUDED.total_listings_ever),
    updated_at = now();

-- Trigger function to increment global listing count on every new listing insert
CREATE OR REPLACE FUNCTION public.increment_global_listings_counter()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    INSERT INTO public.site_metrics (id, total_listings_ever, updated_at)
    VALUES ('global', 1, now())
    ON CONFLICT (id) DO UPDATE
    SET total_listings_ever = public.site_metrics.total_listings_ever + 1,
        updated_at = now();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_increment_global_listings_counter ON public.products;
CREATE TRIGGER trg_increment_global_listings_counter
    AFTER INSERT ON public.products
    FOR EACH ROW
    EXECUTE FUNCTION public.increment_global_listings_counter();
