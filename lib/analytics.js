"use client";

const VISITOR_ID_KEY = "kandistore_vid";
const VISITOR_FIRST_DAY_KEY = "kandistore_vid_first_day";
const SESSION_ID_KEY = "kandistore_sid";
const SESSION_TS_KEY = "kandistore_sid_ts";
const IGNORE_DEVICE_KEY = "kandistore_analytics_ignore";
const SESSION_TIMEOUT_MS = 30 * 60 * 1000;
const DEDUPE_WINDOW_MS = 4000;

const recentEvents = new Map();

function generateId(prefix) {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
        return `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 24)}`;
    }
    return (
        `${prefix}_` +
        Math.random().toString(36).slice(2, 12) +
        Date.now().toString(36)
    );
}

function getTodayMvt() {
    try {
        return new Intl.DateTimeFormat("en-CA", {
            timeZone: "Indian/Maldives",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
        }).format(new Date());
    } catch {
        return new Date().toISOString().slice(0, 10);
    }
}

export function isAnalyticsDeviceIgnored() {
    if (typeof window === "undefined") return false;
    try {
        return localStorage.getItem(IGNORE_DEVICE_KEY) === "1";
    } catch {
        return false;
    }
}

export function setAnalyticsDeviceIgnored(ignored) {
    if (typeof window === "undefined") return;
    try {
        if (ignored) {
            localStorage.setItem(IGNORE_DEVICE_KEY, "1");
        } else {
            localStorage.removeItem(IGNORE_DEVICE_KEY);
        }
    } catch {
        // Ignore storage errors
    }
}

function getVisitorInfo() {
    const today = getTodayMvt();
    try {
        let vid = localStorage.getItem(VISITOR_ID_KEY);
        let firstDay = localStorage.getItem(VISITOR_FIRST_DAY_KEY);
        if (!vid || !/^[a-zA-Z0-9_-]{8,64}$/.test(vid)) {
            vid = generateId("v");
            firstDay = today;
            localStorage.setItem(VISITOR_ID_KEY, vid);
            localStorage.setItem(VISITOR_FIRST_DAY_KEY, firstDay);
            return { visitorId: vid, isNewVisitor: true };
        }
        if (!firstDay) {
            firstDay = today;
            localStorage.setItem(VISITOR_FIRST_DAY_KEY, firstDay);
        }
        return { visitorId: vid, isNewVisitor: firstDay === today };
    } catch {
        return { visitorId: generateId("v"), isNewVisitor: true };
    }
}

function getSessionId() {
    const now = Date.now();
    try {
        let sid = sessionStorage.getItem(SESSION_ID_KEY);
        const lastTs = Number(sessionStorage.getItem(SESSION_TS_KEY) || 0);
        if (!sid || !/^[a-zA-Z0-9_-]{8,64}$/.test(sid) || now - lastTs > SESSION_TIMEOUT_MS) {
            sid = generateId("s");
            sessionStorage.setItem(SESSION_ID_KEY, sid);
        }
        sessionStorage.setItem(SESSION_TS_KEY, String(now));
        return sid;
    } catch {
        return generateId("s");
    }
}

function detectDeviceAndOs() {
    if (typeof window === "undefined") {
        return { deviceType: "mobile", osFamily: "Other", isPwa: false };
    }
    const ua = window.navigator.userAgent || "";
    const width = window.innerWidth || 0;

    let deviceType = "desktop";
    if (/iPad|Tablet|PlayBook|Silk/i.test(ua) || (width >= 640 && width <= 1024 && /Mobile|Android/i.test(ua))) {
        deviceType = "tablet";
    } else if (/Mobi|Android|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua) || (width > 0 && width < 768)) {
        deviceType = "mobile";
    }

    let osFamily = "Other";
    if (/iPhone|iPad|iPod/i.test(ua) || (window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1)) {
        osFamily = "iOS";
    } else if (/Android/i.test(ua)) {
        osFamily = "Android";
    } else if (/Windows/i.test(ua)) {
        osFamily = "Windows";
    } else if (/Mac OS X|Macintosh/i.test(ua)) {
        osFamily = "macOS";
    } else if (/Linux/i.test(ua)) {
        osFamily = "Linux";
    }

    const isPwa = Boolean(
        window.matchMedia?.("(display-mode: standalone)")?.matches ||
            window.navigator.standalone === true
    );

    return { deviceType, osFamily, isPwa };
}

function getReferrerHost() {
    if (typeof document === "undefined" || !document.referrer) return null;
    try {
        const refUrl = new URL(document.referrer);
        if (refUrl.host === window.location.host) return null;
        return refUrl.host.replace(/^www\./i, "").slice(0, 120);
    } catch {
        return null;
    }
}

/**
 * Non-blocking first-party analytics event tracker.
 * Automatically ignores admin routes, respects the "Ignore my device" toggle,
 * and deduplicates rapid duplicate firings (e.g. React Strict Mode).
 */
export function trackEvent(eventName, options = {}) {
    if (typeof window === "undefined" || !eventName) return;
    if (isAnalyticsDeviceIgnored()) return;

    const path = (options.path || window.location.pathname || "/").slice(0, 255);

    // Never track Master Admin browsing; skip /store except explicit seller push_enable
    if (path.startsWith("/admin")) return;
    if (path.startsWith("/store") && eventName !== "push_enable") return;

    // Dedupe rapid duplicate calls (e.g. double mount in dev/StrictMode)
    const dedupeKey = `${eventName}|${path}|${options.productId || ""}|${options.storeId || ""}|${options.dedupeSuffix || ""}`;
    const now = Date.now();
    const lastFired = recentEvents.get(dedupeKey);
    if (lastFired && now - lastFired < DEDUPE_WINDOW_MS) {
        return;
    }
    recentEvents.set(dedupeKey, now);
    if (recentEvents.size > 200) {
        for (const [k, ts] of recentEvents.entries()) {
            if (now - ts > DEDUPE_WINDOW_MS) recentEvents.delete(k);
        }
    }

    const { visitorId, isNewVisitor } = getVisitorInfo();
    const sessionId = getSessionId();
    const { deviceType, osFamily, isPwa } = detectDeviceAndOs();
    const referrerHost = getReferrerHost();

    const payload = JSON.stringify({
        eventName,
        visitorId,
        sessionId,
        isNewVisitor,
        path,
        referrerHost,
        deviceType,
        osFamily,
        isPwa,
        productId: options.productId || null,
        storeId: options.storeId || null,
        category: options.category || null,
        meta: options.meta || {},
    });

    try {
        if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
            const blob = new Blob([payload], { type: "application/json" });
            const queued = navigator.sendBeacon("/api/analytics/track", blob);
            if (queued) return;
        }
        fetch("/api/analytics/track", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: payload,
            keepalive: true,
        }).catch(() => {});
    } catch {
        // Analytics must never interrupt user experience
    }
}
