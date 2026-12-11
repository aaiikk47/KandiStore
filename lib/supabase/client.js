import { createBrowserClient } from "@supabase/ssr";
import { KANDISTORE_BROWSER_COOKIE_OPTIONS } from "./cookieOptions";

export function createClient() {
    return createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
        {
            cookieOptions: KANDISTORE_BROWSER_COOKIE_OPTIONS,
        }
    );
}
