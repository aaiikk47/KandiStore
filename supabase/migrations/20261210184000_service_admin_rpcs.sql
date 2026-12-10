-- Service-role-only RPCs for private.master_admins (revoked from PUBLIC, anon, authenticated)

CREATE OR REPLACE FUNCTION public.srv_check_master_admin(p_email text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1 FROM private.master_admins
        WHERE email = lower(trim(coalesce(p_email, '')))
    );
$$;

CREATE OR REPLACE FUNCTION public.srv_list_master_admins()
RETURNS TABLE (
    email text,
    is_primary boolean,
    added_by text,
    created_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT m.email, m.is_primary, m.added_by, m.created_at
    FROM private.master_admins m
    ORDER BY m.is_primary DESC, m.created_at ASC;
$$;

CREATE OR REPLACE FUNCTION public.srv_add_master_admin(p_email text, p_added_by text)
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
BEGIN
    clean_email := lower(trim(coalesce(p_email, '')));
    IF clean_email = '' OR clean_email !~* '^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$' THEN
        RAISE EXCEPTION 'Please provide a valid email address';
    END IF;

    INSERT INTO private.master_admins (email, is_primary, added_by)
    VALUES (clean_email, false, lower(trim(coalesce(p_added_by, 'admin'))))
    ON CONFLICT (email) DO NOTHING;

    RETURN QUERY
    SELECT m.email, m.is_primary, m.added_by, m.created_at
    FROM private.master_admins m
    WHERE m.email = clean_email;
END;
$$;

CREATE OR REPLACE FUNCTION public.srv_remove_master_admin(p_email text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    clean_email text;
    target_is_primary boolean;
BEGIN
    clean_email := lower(trim(coalesce(p_email, '')));
    SELECT m.is_primary INTO target_is_primary
    FROM private.master_admins m
    WHERE m.email = clean_email;

    IF target_is_primary IS TRUE THEN
        RAISE EXCEPTION 'Cannot remove the primary Master Admin (mhd.aaiikk@gmail.com)';
    END IF;

    DELETE FROM private.master_admins
    WHERE email = clean_email
      AND is_primary = false;

    RETURN FOUND;
END;
$$;

-- Strictly lock execution to service_role ONLY (zero anon/authenticated access)
REVOKE ALL ON FUNCTION public.srv_check_master_admin(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.srv_check_master_admin(text) TO service_role;

REVOKE ALL ON FUNCTION public.srv_list_master_admins() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.srv_list_master_admins() TO service_role;

REVOKE ALL ON FUNCTION public.srv_add_master_admin(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.srv_add_master_admin(text, text) TO service_role;

REVOKE ALL ON FUNCTION public.srv_remove_master_admin(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.srv_remove_master_admin(text) TO service_role;
