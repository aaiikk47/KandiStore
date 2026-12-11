-- Remove legacy combined anon/authenticated SELECT policies that evaluated private.is_master_admin() for anon.
-- Clean role-separated policies ("Anon can view..." and "Authenticated can view...") are already in place.
DROP POLICY IF EXISTS "Public can view active non-banned stores" ON public.stores;
DROP POLICY IF EXISTS "Public can view listings from non-banned stores" ON public.products;
