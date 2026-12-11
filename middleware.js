import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";
import {
    KANDISTORE_BROWSER_COOKIE_OPTIONS,
    KANDISTORE_SESSION_COOKIE_NAME,
    buildHostOnlyCookieOptions,
} from "@/lib/supabase/cookieOptions";

export async function middleware(request) {
    let supabaseResponse = NextResponse.next({ request });

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !anonKey) return supabaseResponse;

    const supabase = createServerClient(url, anonKey, {
        cookieOptions: KANDISTORE_BROWSER_COOKIE_OPTIONS,
        cookies: {
            getAll() {
                return request.cookies.getAll();
            },
            setAll(cookiesToSet) {
                cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
                supabaseResponse = NextResponse.next({ request });
                cookiesToSet.forEach(({ name, value, options }) =>
                    supabaseResponse.cookies.set(
                        name,
                        value,
                        buildHostOnlyCookieOptions(options)
                    )
                );
            },
        },
    });

    const {
        data: { user },
        error: authError,
    } = await supabase.auth.getUser();

    // Maintain a strict backend-only HttpOnly host-only session cookie for kandistore.atolldesk.com
    // Never clear it on transient network errors so sellers stay signed in across deploys.
    const hasSessionMarker = Boolean(request.cookies.get(KANDISTORE_SESSION_COOKIE_NAME)?.value);
    if (user && !hasSessionMarker) {
        supabaseResponse.cookies.set(
            KANDISTORE_SESSION_COOKIE_NAME,
            user.id,
            buildHostOnlyCookieOptions({}, { httpOnly: true })
        );
    } else if (!user && !authError && hasSessionMarker) {
        supabaseResponse.cookies.set(
            KANDISTORE_SESSION_COOKIE_NAME,
            "",
            buildHostOnlyCookieOptions({ maxAge: 0 }, { httpOnly: true })
        );
    }

    return supabaseResponse;
}

export const config = {
    matcher: [
        "/((?!_next/static|_next/image|favicon.ico|manifest.json|sw.js|icon.svg|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ttf|otf|woff|woff2)$).*)",
    ],
};
