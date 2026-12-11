-- Track permanent cumulative listing count per seller so "My Total Listings"
-- and per-seller total listing counts go up on new posts and never reset on delete.
ALTER TABLE public.stores
    ADD COLUMN IF NOT EXISTS total_listings_ever bigint NOT NULL DEFAULT 0;

-- Backfill existing stores with at least their current product count
UPDATE public.stores s
SET total_listings_ever = GREATEST(
    COALESCE(s.total_listings_ever, 0),
    (SELECT COUNT(*)::bigint FROM public.products p WHERE p.store_id = s.id)
);

-- Update AFTER INSERT trigger function on public.products to increment BOTH
-- global site_metrics.total_listings_ever AND per-store stores.total_listings_ever.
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

    UPDATE public.stores
    SET total_listings_ever = COALESCE(total_listings_ever, 0) + 1
    WHERE id = NEW.store_id;

    RETURN NEW;
END;
$$;
