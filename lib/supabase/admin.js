import { createClient } from "@supabase/supabase-js";

// Strictly server-only client using SUPABASE_SERVICE_ROLE_KEY.
// NEVER import this file into any "use client" component.
export function createAdminSupabase() {
    if (typeof window !== "undefined") {
        throw new Error("createAdminSupabase must never run in the browser.");
    }
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !serviceKey) {
        throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.");
    }
    return createClient(url, serviceKey, {
        auth: {
            autoRefreshToken: false,
            persistSession: false,
        },
    });
}
