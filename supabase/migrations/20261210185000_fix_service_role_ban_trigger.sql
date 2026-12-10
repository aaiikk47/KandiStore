-- Allow verified service_role server routes & Master Admins to moderate stores
-- while still preventing normal authenticated store owners from self-unbanning.

GRANT EXECUTE ON FUNCTION private.is_master_admin() TO service_role;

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
    RETURN NEW;
END;
$$;
