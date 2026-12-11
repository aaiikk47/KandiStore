import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import {
    KANDISTORE_BROWSER_COOKIE_OPTIONS,
    buildHostOnlyCookieOptions,
} from "./cookieOptions";

export async function createServerSupabase() {
    const cookieStore = await cookies();

    return createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
        {
            cookieOptions: KANDISTORE_BROWSER_COOKIE_OPTIONS,
            cookies: {
                getAll() {
                    return cookieStore.getAll();
                },
                setAll(cookiesToSet) {
                    try {
                        cookiesToSet.forEach(({ name, value, options }) =>
                            cookieStore.set(name, value, buildHostOnlyCookieOptions(options))
                        );
                    } catch {
                        // Called from Server Component where cookies cannot be mutated
                    }
                },
            },
        }
    );
}
