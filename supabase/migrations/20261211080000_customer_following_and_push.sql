-- =============================================================================
-- Customer Seller Following & Guest Push Notifications
-- =============================================================================

-- 1. Public follower count column on stores (maintained automatically by trigger)
ALTER TABLE public.stores
    ADD COLUMN IF NOT EXISTS follower_count integer NOT NULL DEFAULT 0
    CHECK (follower_count >= 0);

-- Prevent non-admin store owners from tampering with follower_count on direct UPDATE
CREATE OR REPLACE FUNCTION public.guard_store_moderation_fields()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    IF current_user IN ('service_role', 'postgres', 'supabase_admin')
       OR coalesce((SELECT auth.role()), '') = 'service_role'
       OR private.is_master_admin()
    THEN
        RETURN NEW;
    END IF;

    NEW.is_banned := OLD.is_banned;
    NEW.banned_reason := OLD.banned_reason;
    NEW.is_active := OLD.is_active;
    NEW.user_id := OLD.user_id;
    NEW.follower_count := OLD.follower_count;
    RETURN NEW;
END;
$$;

-- 2. Store Followers (guest-friendly via anonymous device token, no login required)
CREATE TABLE IF NOT EXISTS public.store_followers (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
    follower_token text NOT NULL CHECK (char_length(trim(follower_token)) BETWEEN 16 AND 128),
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (store_id, follower_token)
);

CREATE INDEX IF NOT EXISTS idx_store_followers_store_id
    ON public.store_followers (store_id);
CREATE INDEX IF NOT EXISTS idx_store_followers_token
    ON public.store_followers (follower_token);

ALTER TABLE public.store_followers ENABLE ROW LEVEL SECURITY;
-- Intentionally no anon/authenticated policies: all access goes through server API routes
-- using service_role so follower tokens are never publicly readable or enumerable.

-- Keep stores.follower_count automatically synchronized
CREATE OR REPLACE FUNCTION public.sync_store_follower_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE public.stores
        SET follower_count = (
            SELECT count(*)::integer
            FROM public.store_followers
            WHERE store_id = NEW.store_id
        )
        WHERE id = NEW.store_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE public.stores
        SET follower_count = (
            SELECT count(*)::integer
            FROM public.store_followers
            WHERE store_id = OLD.store_id
        )
        WHERE id = OLD.store_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_store_follower_count ON public.store_followers;
CREATE TRIGGER trg_sync_store_follower_count
    AFTER INSERT OR DELETE ON public.store_followers
    FOR EACH ROW EXECUTE FUNCTION public.sync_store_follower_count();

-- 3. Guest / Customer Push Subscriptions (no login required)
CREATE TABLE IF NOT EXISTS public.customer_push_subscriptions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    follower_token text NOT NULL CHECK (char_length(trim(follower_token)) BETWEEN 16 AND 128),
    endpoint text NOT NULL UNIQUE CHECK (char_length(endpoint) BETWEEN 16 AND 2048),
    p256dh text NOT NULL CHECK (char_length(p256dh) BETWEEN 16 AND 512),
    auth text NOT NULL CHECK (char_length(auth) BETWEEN 8 AND 256),
    notify_all_listings boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_customer_push_follower_token
    ON public.customer_push_subscriptions (follower_token);
CREATE INDEX IF NOT EXISTS idx_customer_push_notify_all
    ON public.customer_push_subscriptions (notify_all_listings)
    WHERE notify_all_listings = true;

DROP TRIGGER IF EXISTS trg_customer_push_updated_at ON public.customer_push_subscriptions;
CREATE TRIGGER trg_customer_push_updated_at
    BEFORE UPDATE ON public.customer_push_subscriptions
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.customer_push_subscriptions ENABLE ROW LEVEL SECURITY;
-- Intentionally no anon/authenticated policies: push endpoints and encryption keys
-- are strictly managed via Next.js server API routes using service_role.
