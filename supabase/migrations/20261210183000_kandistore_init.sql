-- =============================================================================
-- KandiStore ("Buy & Sell Kanditheemu") — Hardened Initial Schema & RLS
-- =============================================================================

-- 1. PRIVATE SCHEMA FOR INTERNAL TABLES (not exposed by Data API)
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
REVOKE ALL ON SCHEMA private FROM anon;
REVOKE ALL ON SCHEMA private FROM authenticated;

CREATE TABLE IF NOT EXISTS private.master_admins (
    email text PRIMARY KEY CHECK (email = lower(email) AND position('@' in email) > 1),
    is_primary boolean NOT NULL DEFAULT false,
    added_by text,
    created_at timestamptz NOT NULL DEFAULT now()
);

-- Seed primary protected Master Admin
INSERT INTO private.master_admins (email, is_primary, added_by)
VALUES ('mhd.aaiikk@gmail.com', true, 'system')
ON CONFLICT (email) DO UPDATE SET is_primary = true;

-- =============================================================================
-- 2. LOCKED HELPER FUNCTIONS (SET search_path = '')
-- =============================================================================

-- Checks verified auth.users email against private.master_admins (NEVER user_metadata)
CREATE OR REPLACE FUNCTION public.is_master_admin()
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

REVOKE ALL ON FUNCTION public.is_master_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_master_admin() TO authenticated;

CREATE OR REPLACE FUNCTION public.list_master_admins()
RETURNS TABLE (
    email text,
    is_primary boolean,
    added_by text,
    created_at timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF NOT public.is_master_admin() THEN
        RAISE EXCEPTION 'Forbidden: Master Admin access required';
    END IF;

    RETURN QUERY
    SELECT m.email, m.is_primary, m.added_by, m.created_at
    FROM private.master_admins m
    ORDER BY m.is_primary DESC, m.created_at ASC;
END;
$$;

REVOKE ALL ON FUNCTION public.list_master_admins() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.list_master_admins() TO authenticated;

CREATE OR REPLACE FUNCTION public.add_master_admin(target_email text)
RETURNS TABLE (
    email text,
    is_primary boolean,
    added_by text,
    created_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    clean_email text;
    actor_email text;
BEGIN
    IF NOT public.is_master_admin() THEN
        RAISE EXCEPTION 'Forbidden: Master Admin access required';
    END IF;

    clean_email := lower(trim(coalesce(target_email, '')));
    IF clean_email = '' OR clean_email !~* '^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$' THEN
        RAISE EXCEPTION 'Please provide a valid email address';
    END IF;

    SELECT lower(u.email) INTO actor_email
    FROM auth.users u
    WHERE u.id = (SELECT auth.uid());

    INSERT INTO private.master_admins (email, is_primary, added_by)
    VALUES (clean_email, false, coalesce(actor_email, 'admin'))
    ON CONFLICT (email) DO NOTHING;

    RETURN QUERY
    SELECT m.email, m.is_primary, m.added_by, m.created_at
    FROM private.master_admins m
    WHERE m.email = clean_email;
END;
$$;

REVOKE ALL ON FUNCTION public.add_master_admin(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.add_master_admin(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.remove_master_admin(target_email text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    clean_email text;
    target_is_primary boolean;
BEGIN
    IF NOT public.is_master_admin() THEN
        RAISE EXCEPTION 'Forbidden: Master Admin access required';
    END IF;

    clean_email := lower(trim(coalesce(target_email, '')));

    SELECT m.is_primary INTO target_is_primary
    FROM private.master_admins m
    WHERE m.email = clean_email;

    IF target_is_primary IS TRUE THEN
        RAISE EXCEPTION 'Cannot remove the primary Master Admin';
    END IF;

    DELETE FROM private.master_admins
    WHERE email = clean_email
      AND is_primary = false;

    RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.remove_master_admin(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.remove_master_admin(text) TO authenticated;

-- Generic updated_at trigger function (SECURITY INVOKER, locked search_path)
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    NEW.updated_at := now();
    RETURN NEW;
END;
$$;

-- =============================================================================
-- 3. PUBLIC TABLES
-- =============================================================================

-- STORES (Seller Profiles)
CREATE TABLE IF NOT EXISTS public.stores (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
    name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 120),
    username text NOT NULL UNIQUE CHECK (username ~ '^[a-z0-9][a-z0-9_-]{1,39}$'),
    business_type text NOT NULL DEFAULT 'INDIVIDUAL'
        CHECK (business_type IN ('INDIVIDUAL', 'HOME_BUSINESS', 'SHOP', 'RESTAURANT', 'SERVICE')),
    description text,
    address text NOT NULL DEFAULT 'Kanditheemu, Shaviyani Atoll',
    contact text NOT NULL CHECK (char_length(trim(contact)) BETWEEN 7 AND 30),
    email text NOT NULL CHECK (position('@' in email) > 1),
    logo text,
    bml_account_name text,
    bml_account_number text,
    mib_account_name text,
    mib_account_number text,
    accepts_cash boolean NOT NULL DEFAULT true,
    offers_delivery boolean NOT NULL DEFAULT false,
    delivery_note text,
    is_active boolean NOT NULL DEFAULT true,
    is_banned boolean NOT NULL DEFAULT false,
    banned_reason text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_stores_user_id ON public.stores (user_id);
CREATE INDEX IF NOT EXISTS idx_stores_business_type ON public.stores (business_type);
CREATE INDEX IF NOT EXISTS idx_stores_is_banned ON public.stores (is_banned);

DROP TRIGGER IF EXISTS trg_stores_updated_at ON public.stores;
CREATE TRIGGER trg_stores_updated_at
    BEFORE UPDATE ON public.stores
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Prevent non-admin store owners from unbanning themselves or altering moderation flags
CREATE OR REPLACE FUNCTION public.guard_store_moderation_fields()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    IF NOT public.is_master_admin() THEN
        NEW.is_banned := OLD.is_banned;
        NEW.banned_reason := OLD.banned_reason;
        NEW.is_active := OLD.is_active;
        NEW.user_id := OLD.user_id;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_store_moderation ON public.stores;
CREATE TRIGGER trg_guard_store_moderation
    BEFORE UPDATE ON public.stores
    FOR EACH ROW EXECUTE FUNCTION public.guard_store_moderation_fields();

-- SEQUENTIAL ITEM CODE (KND-101, KND-102, ...)
CREATE SEQUENCE IF NOT EXISTS public.item_code_seq START WITH 101 INCREMENT BY 1;

CREATE OR REPLACE FUNCTION public.assign_item_code()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    IF NEW.item_code IS NULL OR trim(NEW.item_code) = '' THEN
        NEW.item_code := 'KND-' || nextval('public.item_code_seq')::text;
    END IF;
    RETURN NEW;
END;
$$;

-- PRODUCTS (Items & Island Announcements)
CREATE TABLE IF NOT EXISTS public.products (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
    user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    item_code text NOT NULL UNIQUE,
    listing_type text NOT NULL DEFAULT 'ITEM'
        CHECK (listing_type IN ('ITEM', 'ANNOUNCEMENT')),
    name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 180),
    description text,
    price numeric(12, 2) CHECK (price IS NULL OR price >= 0),
    mrp numeric(12, 2) CHECK (mrp IS NULL OR mrp >= 0),
    images text[] NOT NULL DEFAULT '{}',
    category text NOT NULL,
    in_stock boolean NOT NULL DEFAULT true,
    is_poster_only boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_products_store_id ON public.products (store_id);
CREATE INDEX IF NOT EXISTS idx_products_user_id ON public.products (user_id);
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products (category);
CREATE INDEX IF NOT EXISTS idx_products_listing_type ON public.products (listing_type);
CREATE INDEX IF NOT EXISTS idx_products_created_at ON public.products (created_at DESC);

DROP TRIGGER IF EXISTS trg_products_item_code ON public.products;
CREATE TRIGGER trg_products_item_code
    BEFORE INSERT ON public.products
    FOR EACH ROW EXECUTE FUNCTION public.assign_item_code();

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at
    BEFORE UPDATE ON public.products
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- BUY NOW REQUESTS (Buyer Name, Mobile, Optional Delivery — Private to Seller & Admin)
CREATE TABLE IF NOT EXISTS public.buy_now_requests (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
    seller_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    item_code text NOT NULL,
    product_name text NOT NULL,
    price numeric(12, 2),
    buyer_name text NOT NULL CHECK (char_length(trim(buyer_name)) BETWEEN 1 AND 120),
    buyer_mobile text NOT NULL CHECK (char_length(trim(buyer_mobile)) BETWEEN 7 AND 30),
    wants_delivery boolean NOT NULL DEFAULT false,
    note text,
    status text NOT NULL DEFAULT 'NEW'
        CHECK (status IN ('NEW', 'CONTACTED', 'COMPLETED', 'CANCELLED')),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_buy_now_store_id ON public.buy_now_requests (store_id);
CREATE INDEX IF NOT EXISTS idx_buy_now_seller_user_id ON public.buy_now_requests (seller_user_id);
CREATE INDEX IF NOT EXISTS idx_buy_now_product_id ON public.buy_now_requests (product_id);
CREATE INDEX IF NOT EXISTS idx_buy_now_created_at ON public.buy_now_requests (created_at DESC);

DROP TRIGGER IF EXISTS trg_buy_now_updated_at ON public.buy_now_requests;
CREATE TRIGGER trg_buy_now_updated_at
    BEFORE UPDATE ON public.buy_now_requests
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Prevent sellers from tampering with immutable buyer request metadata on UPDATE (status only)
CREATE OR REPLACE FUNCTION public.guard_buy_now_immutable_fields()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    NEW.product_id := OLD.product_id;
    NEW.store_id := OLD.store_id;
    NEW.seller_user_id := OLD.seller_user_id;
    NEW.item_code := OLD.item_code;
    NEW.product_name := OLD.product_name;
    NEW.price := OLD.price;
    NEW.buyer_name := OLD.buyer_name;
    NEW.buyer_mobile := OLD.buyer_mobile;
    NEW.wants_delivery := OLD.wants_delivery;
    NEW.note := OLD.note;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_buy_now_immutable ON public.buy_now_requests;
CREATE TRIGGER trg_guard_buy_now_immutable
    BEFORE UPDATE ON public.buy_now_requests
    FOR EACH ROW EXECUTE FUNCTION public.guard_buy_now_immutable_fields();

-- PUSH SUBSCRIPTIONS (Web Push VAPID Endpoints — Strictly Private to Owner)
CREATE TABLE IF NOT EXISTS public.push_subscriptions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
    user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    endpoint text NOT NULL UNIQUE,
    p256dh text NOT NULL,
    auth text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_push_subs_store_id ON public.push_subscriptions (store_id);
CREATE INDEX IF NOT EXISTS idx_push_subs_user_id ON public.push_subscriptions (user_id);

-- =============================================================================
-- 4. ROW LEVEL SECURITY (RLS) — ENABLED ON EVERY PUBLIC TABLE
-- =============================================================================

ALTER TABLE public.stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.buy_now_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

-- ---- STORES POLICIES ----
DROP POLICY IF EXISTS "Public can view active non-banned stores" ON public.stores;
CREATE POLICY "Public can view active non-banned stores"
    ON public.stores FOR SELECT
    TO anon, authenticated
    USING (
        is_banned = false
        OR (SELECT auth.uid()) = user_id
        OR public.is_master_admin()
    );

DROP POLICY IF EXISTS "Authenticated users can create their own store" ON public.stores;
CREATE POLICY "Authenticated users can create their own store"
    ON public.stores FOR INSERT
    TO authenticated
    WITH CHECK (
        (SELECT auth.uid()) = user_id
        AND is_banned = false
        AND is_active = true
    );

DROP POLICY IF EXISTS "Store owners can update their own store" ON public.stores;
CREATE POLICY "Store owners can update their own store"
    ON public.stores FOR UPDATE
    TO authenticated
    USING ((SELECT auth.uid()) = user_id)
    WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Master admins can moderate any store" ON public.stores;
CREATE POLICY "Master admins can moderate any store"
    ON public.stores FOR UPDATE
    TO authenticated
    USING (public.is_master_admin())
    WITH CHECK (public.is_master_admin());

DROP POLICY IF EXISTS "Store owners or master admins can delete store" ON public.stores;
CREATE POLICY "Store owners or master admins can delete store"
    ON public.stores FOR DELETE
    TO authenticated
    USING ((SELECT auth.uid()) = user_id OR public.is_master_admin());

-- ---- PRODUCTS POLICIES ----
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
        OR public.is_master_admin()
    );

DROP POLICY IF EXISTS "Active store owners can insert listings" ON public.products;
CREATE POLICY "Active store owners can insert listings"
    ON public.products FOR INSERT
    TO authenticated
    WITH CHECK (
        (SELECT auth.uid()) = user_id
        AND EXISTS (
            SELECT 1 FROM public.stores s
            WHERE s.id = products.store_id
              AND s.user_id = (SELECT auth.uid())
              AND s.is_banned = false
        )
    );

DROP POLICY IF EXISTS "Active store owners can update their own listings" ON public.products;
CREATE POLICY "Active store owners can update their own listings"
    ON public.products FOR UPDATE
    TO authenticated
    USING ((SELECT auth.uid()) = user_id)
    WITH CHECK (
        (SELECT auth.uid()) = user_id
        AND EXISTS (
            SELECT 1 FROM public.stores s
            WHERE s.id = products.store_id
              AND s.user_id = (SELECT auth.uid())
              AND s.is_banned = false
        )
    );

DROP POLICY IF EXISTS "Owners or master admins can delete listings" ON public.products;
CREATE POLICY "Owners or master admins can delete listings"
    ON public.products FOR DELETE
    TO authenticated
    USING ((SELECT auth.uid()) = user_id OR public.is_master_admin());

-- ---- BUY NOW REQUESTS POLICIES ----
DROP POLICY IF EXISTS "Sellers and master admins can view their buy now requests" ON public.buy_now_requests;
CREATE POLICY "Sellers and master admins can view their buy now requests"
    ON public.buy_now_requests FOR SELECT
    TO authenticated
    USING ((SELECT auth.uid()) = seller_user_id OR public.is_master_admin());

DROP POLICY IF EXISTS "Buyers can submit valid buy now requests" ON public.buy_now_requests;
CREATE POLICY "Buyers can submit valid buy now requests"
    ON public.buy_now_requests FOR INSERT
    TO anon, authenticated
    WITH CHECK (
        status = 'NEW'
        AND EXISTS (
            SELECT 1
            FROM public.products p
            INNER JOIN public.stores s ON s.id = p.store_id
            WHERE p.id = buy_now_requests.product_id
              AND p.store_id = buy_now_requests.store_id
              AND p.user_id = buy_now_requests.seller_user_id
              AND p.in_stock = true
              AND p.listing_type = 'ITEM'
              AND s.is_banned = false
        )
    );

DROP POLICY IF EXISTS "Sellers can update status of their buy now requests" ON public.buy_now_requests;
CREATE POLICY "Sellers can update status of their buy now requests"
    ON public.buy_now_requests FOR UPDATE
    TO authenticated
    USING ((SELECT auth.uid()) = seller_user_id)
    WITH CHECK ((SELECT auth.uid()) = seller_user_id);

DROP POLICY IF EXISTS "Master admins can delete buy now requests" ON public.buy_now_requests;
CREATE POLICY "Master admins can delete buy now requests"
    ON public.buy_now_requests FOR DELETE
    TO authenticated
    USING (public.is_master_admin());

-- ---- PUSH SUBSCRIPTIONS POLICIES ----
DROP POLICY IF EXISTS "Sellers can view their own push subscriptions" ON public.push_subscriptions;
CREATE POLICY "Sellers can view their own push subscriptions"
    ON public.push_subscriptions FOR SELECT
    TO authenticated
    USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Sellers can insert their own push subscriptions" ON public.push_subscriptions;
CREATE POLICY "Sellers can insert their own push subscriptions"
    ON public.push_subscriptions FOR INSERT
    TO authenticated
    WITH CHECK (
        (SELECT auth.uid()) = user_id
        AND EXISTS (
            SELECT 1 FROM public.stores s
            WHERE s.id = push_subscriptions.store_id AND s.user_id = (SELECT auth.uid())
        )
    );

DROP POLICY IF EXISTS "Sellers can update their own push subscriptions" ON public.push_subscriptions;
CREATE POLICY "Sellers can update their own push subscriptions"
    ON public.push_subscriptions FOR UPDATE
    TO authenticated
    USING ((SELECT auth.uid()) = user_id)
    WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Sellers can delete their own push subscriptions" ON public.push_subscriptions;
CREATE POLICY "Sellers can delete their own push subscriptions"
    ON public.push_subscriptions FOR DELETE
    TO authenticated
    USING ((SELECT auth.uid()) = user_id);

-- =============================================================================
-- 5. STORAGE BUCKET & RLS ON storage.objects
-- =============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'listing-images',
    'listing-images',
    true,
    5242880,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE SET
    public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public can read listing images" ON storage.objects;
CREATE POLICY "Public can read listing images"
    ON storage.objects FOR SELECT
    TO anon, authenticated
    USING (bucket_id = 'listing-images');

DROP POLICY IF EXISTS "Authenticated users upload into own folder" ON storage.objects;
CREATE POLICY "Authenticated users upload into own folder"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (
        bucket_id = 'listing-images'
        AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
    );

DROP POLICY IF EXISTS "Authenticated users update own listing images" ON storage.objects;
CREATE POLICY "Authenticated users update own listing images"
    ON storage.objects FOR UPDATE
    TO authenticated
    USING (
        bucket_id = 'listing-images'
        AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
    )
    WITH CHECK (
        bucket_id = 'listing-images'
        AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
    );

DROP POLICY IF EXISTS "Authenticated users delete own listing images" ON storage.objects;
CREATE POLICY "Authenticated users delete own listing images"
    ON storage.objects FOR DELETE
    TO authenticated
    USING (
        bucket_id = 'listing-images'
        AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
    );
