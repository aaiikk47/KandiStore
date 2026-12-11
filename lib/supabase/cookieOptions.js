/**
 * Host-only cookie configuration for KandiStore.
 *
 * IMPORTANT: Intentionally omits the `domain` attribute so browsers create
 * host-only cookies locked strictly to `kandistore.atolldesk.com` (never
 * leaking to or colliding with `foody.atolldesk.com` or other subdomains).
 */

export const KANDISTORE_AUTH_COOKIE_NAME = "kandistore_auth";
export const KANDISTORE_SESSION_COOKIE_NAME = "kandistore_session";
export const KANDISTORE_COOKIE_MAX_AGE = 60 * 60 * 24 * 90; // 90 days in seconds (auto-refreshed on visit)

const isProd = process.env.NODE_ENV === "production";

export const KANDISTORE_BROWSER_COOKIE_OPTIONS = {
    name: KANDISTORE_AUTH_COOKIE_NAME,
    path: "/",
    sameSite: "lax",
    secure: isProd,
    maxAge: KANDISTORE_COOKIE_MAX_AGE,
};

/**
 * Normalizes cookie options for server-side Set-Cookie headers.
 * Strips any `domain` attribute to guarantee host-only scoping.
 */
export function buildHostOnlyCookieOptions(options = {}, { httpOnly } = {}) {
    const next = {
        ...options,
        path: "/",
        sameSite: "lax",
        secure: isProd,
    };

    // Never emit Domain so cookies stay host-only to kandistore.atolldesk.com
    delete next.domain;

    // Preserve deletion cookies (maxAge === 0), otherwise enforce 7-day Max-Age
    if (options?.maxAge !== 0) {
        next.maxAge = KANDISTORE_COOKIE_MAX_AGE;
    }

    if (typeof httpOnly === "boolean") {
        next.httpOnly = httpOnly;
    }

    return next;
}
