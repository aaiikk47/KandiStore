-- Move is_master_admin() out of exposed `public` schema into `private` schema
-- so zero SECURITY DEFINER functions are exposed on /rest/v1/rpc/*

CREATE OR REPLACE FUNCTION private.is_master_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM auth.users u
        INNER JOIN private.master_admins a
            ON lower(u.email) = a.email
        WHERE u.id = (SELECT auth.uid())
          AND u.email_confirmed_at IS NOT NULL
    );
$$;

REVOKE ALL ON FUNCTION private.is_master_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION private.is_master_admin() FROM anon;
REVOKE ALL ON FUNCTION private.is_master_admin() FROM authenticated;
GRANT USAGE ON SCHEMA private TO authenticated;
GRANT EXECUTE ON FUNCTION private.is_master_admin() TO authenticated;

-- Update store moderation trigger to call private.is_master_admin()
CREATE OR REPLACE FUNCTION public.guard_store_moderation_fields()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    IF NOT private.is_master_admin() THEN
        NEW.is_banned := OLD.is_banned;
        NEW.banned_reason := OLD.banned_reason;
        NEW.is_active := OLD.is_active;
        NEW.user_id := OLD.user_id;
    END IF;
    RETURN NEW;
END;
$$;

-- Re-point RLS policies to private.is_master_admin()
DROP POLICY IF EXISTS "Public can view active non-banned stores" ON public.stores;
CREATE POLICY "Public can view active non-banned stores"
    ON public.stores FOR SELECT
    TO anon, authenticated
    USING (
        is_banned = false
        OR (SELECT auth.uid()) = user_id
        OR private.is_master_admin()
    );

DROP POLICY IF EXISTS "Master admins can moderate any store" ON public.stores;
CREATE POLICY "Master admins can moderate any store"
    ON public.stores FOR UPDATE
    TO authenticated
    USING (private.is_master_admin())
    WITH CHECK (private.is_master_admin());

DROP POLICY IF EXISTS "Store owners or master admins can delete store" ON public.stores;
CREATE POLICY "Store owners or master admins can delete store"
    ON public.stores FOR DELETE
    TO authenticated
    USING ((SELECT auth.uid()) = user_id OR private.is_master_admin());

DROP POLICY IF EXISTS "Public can view listings from non-banned stores" ON public.products;
CREATE POLICY "Public can view listings from non-banned stores"
    ON public.products FOR SELECT
    TO anon, authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.stores s
            WHERE s.id = products.store_id AND s.is_banned = false
        )
        OR (SELECT auth.uid()) = user_id
        OR private.is_master_admin()
    );

DROP POLICY IF EXISTS "Owners or master admins can delete listings" ON public.products;
CREATE POLICY "Owners or master admins can delete listings"
    ON public.products FOR DELETE
    TO authenticated
    USING ((SELECT auth.uid()) = user_id OR private.is_master_admin());

DROP POLICY IF EXISTS "Sellers and master admins can view their buy now requests" ON public.buy_now_requests;
CREATE POLICY "Sellers and master admins can view their buy now requests"
    ON public.buy_now_requests FOR SELECT
    TO authenticated
    USING ((SELECT auth.uid()) = seller_user_id OR private.is_master_admin());

DROP POLICY IF EXISTS "Master admins can delete buy now requests" ON public.buy_now_requests;
CREATE POLICY "Master admins can delete buy now requests"
    ON public.buy_now_requests FOR DELETE
    TO authenticated
    USING (private.is_master_admin());

-- Drop public SECURITY DEFINER functions (admin CRUD moves to Next.js Server API routes)
DROP FUNCTION IF EXISTS public.add_master_admin(text);
DROP FUNCTION IF EXISTS public.remove_master_admin(text);
DROP FUNCTION IF EXISTS public.list_master_admins();
DROP FUNCTION IF EXISTS public.is_master_admin();

-- Service-role-only helper RPCs in private schema (not exposed to PostgREST, called via SQL/server)
-- Also grant service_role access to private.master_admins for Next.js API routes
GRANT USAGE ON SCHEMA private TO service_role;
GRANT ALL ON TABLE private.master_admins TO service_role;
