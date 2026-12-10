-- Separate `anon` and `authenticated` SELECT policies on stores & products
-- so `anon` never evaluates private.is_master_admin() and needs zero grants on `private` schema.

DROP POLICY IF EXISTS "Public can view active non-banned stores" ON public.stores;

CREATE POLICY "Anon can view non-banned stores"
    ON public.stores FOR SELECT
    TO anon
    USING (is_banned = false);

CREATE POLICY "Authenticated can view non-banned or own or admin stores"
    ON public.stores FOR SELECT
    TO authenticated
    USING (
        is_banned = false
        OR (SELECT auth.uid()) = user_id
        OR private.is_master_admin()
    );

DROP POLICY IF EXISTS "Public can view listings from non-banned stores" ON public.products;

CREATE POLICY "Anon can view listings from non-banned stores"
    ON public.products FOR SELECT
    TO anon
    USING (
        EXISTS (
            SELECT 1 FROM public.stores s
            WHERE s.id = products.store_id AND s.is_banned = false
        )
    );

CREATE POLICY "Authenticated can view public, own, or admin listings"
    ON public.products FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.stores s
            WHERE s.id = products.store_id AND s.is_banned = false
        )
        OR (SELECT auth.uid()) = user_id
        OR private.is_master_admin()
    );
