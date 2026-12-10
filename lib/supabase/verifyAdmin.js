import { createServerSupabase } from "./server";
import { createAdminSupabase } from "./admin";

/**
 * Verifies the caller's Supabase session (via auth.getUser, NEVER user_metadata)
 * and checks their confirmed email against private.master_admins.
 */
export async function verifyMasterAdmin() {
    const supabase = await createServerSupabase();
    const {
        data: { user },
        error,
    } = await supabase.auth.getUser();

    if (error || !user || !user.email) {
        return { ok: false, status: 401, error: "Sign in required", user: null };
    }

    if (!user.email_confirmed_at) {
        return {
            ok: false,
            status: 403,
            error: "Please verify your email before accessing Master Admin",
            user,
        };
    }

    const adminSupabase = createAdminSupabase();
    const { data: isAdmin, error: rpcError } = await adminSupabase.rpc(
        "srv_check_master_admin",
        { p_email: user.email }
    );

    if (rpcError || !isAdmin) {
        return {
            ok: false,
            status: 403,
            error: "Forbidden: your account is not authorized as a Master Admin",
            user,
        };
    }

    return { ok: true, status: 200, user, adminSupabase };
}
