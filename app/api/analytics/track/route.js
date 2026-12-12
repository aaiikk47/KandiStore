import { NextResponse } from "next/server";
import { createAdminSupabase } from "@/lib/supabase/admin";

const ALLOWED_EVENTS = new Set([
    "page_view",
    "product_view",
    "buy_now_open",
    "buy_now_submit",
    "viber_click",
    "call_click",
    "share_viber",
    "copy_item_code",
    "copy_bank_account",
    "search",
    "filter_apply",
    "store_view",
    "store_follow",
    "push_enable",
    "pwa_install",
]);

const ALLOWED_DEVICES = new Set(["mobile", "tablet", "desktop"]);

// Keep real mobile in-app browsers (Viber, Instagram, Facebook IAB) while excluding crawlers/bots.
const BOT_UA_REGEX =
    /\b(bot|crawler|spider|slurp|bingpreview|facebookexternalhit|facebot|twitterbot|slackbot|discordbot|telegrambot|linkedinbot|applebot|googlebot|yandex|baiduspider|duckduckbot|semrush|ahrefs|mj12bot|dotbot|petalbot|bytespider|headlesschrome|lighthouse|pagespeed|gtmetrix|pingdom|uptimerobot|vercel-screenshot|curl|wget|python-requests|go-http-client|axios|node-fetch)\b/i;

// Lightweight per-visitor burst limiter (max 60 events / 60s window per serverless instance)
const rateBucket = new Map();
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_EVENTS = 60;

function isRateLimited(key) {
    const now = Date.now();
    if (rateBucket.size > 2000) {
        for (const [k, v] of rateBucket.entries()) {
            if (now - v.start > RATE_WINDOW_MS) rateBucket.delete(k);
        }
    }
    const entry = rateBucket.get(key);
    if (!entry || now - entry.start > RATE_WINDOW_MS) {
        rateBucket.set(key, { start: now, count: 1 });
        return false;
    }
    entry.count += 1;
    return entry.count > RATE_MAX_EVENTS;
}

function cleanStr(val, maxLen) {
    if (typeof val !== "string") return null;
    const trimmed = val.trim();
    if (!trimmed) return null;
    return trimmed.slice(0, maxLen);
}

function cleanId(val) {
    const s = cleanStr(val, 64);
    if (!s) return null;
    return /^[a-zA-Z0-9_-]{8,64}$/.test(s) ? s : null;
}

function sanitizeMeta(eventName, rawMeta) {
    if (!rawMeta || typeof rawMeta !== "object" || Array.isArray(rawMeta)) {
        return {};
    }
    const safe = {};
    switch (eventName) {
        case "search": {
            const query = cleanStr(rawMeta.query, 80);
            if (query) safe.query = query;
            if (typeof rawMeta.resultsCount === "number" && Number.isFinite(rawMeta.resultsCount)) {
                safe.resultsCount = Math.max(0, Math.min(10000, Math.floor(rawMeta.resultsCount)));
            }
            if (typeof rawMeta.zeroResults === "boolean") {
                safe.zeroResults = rawMeta.zeroResults;
            }
            break;
        }
        case "filter_apply": {
            const filterType = cleanStr(rawMeta.filterType, 32);
            const value = cleanStr(rawMeta.value, 64);
            if (filterType) safe.filterType = filterType;
            if (value) safe.value = value;
            break;
        }
        case "copy_bank_account": {
            const bank = cleanStr(rawMeta.bank, 16);
            if (bank === "BML" || bank === "MIB") safe.bank = bank;
            break;
        }
        case "store_follow": {
            const action = rawMeta.action === "unfollow" ? "unfollow" : "follow";
            safe.action = action;
            break;
        }
        case "push_enable": {
            const role = rawMeta.role === "seller" ? "seller" : "customer";
            safe.role = role;
            break;
        }
        case "pwa_install": {
            const platform = cleanStr(rawMeta.platform, 24);
            if (platform) safe.platform = platform;
            break;
        }
        case "buy_now_submit": {
            if (typeof rawMeta.wantsDelivery === "boolean") {
                safe.wantsDelivery = rawMeta.wantsDelivery;
            }
            const itemCode = cleanStr(rawMeta.itemCode, 24);
            if (itemCode) safe.itemCode = itemCode;
            break;
        }
        case "product_view":
        case "buy_now_open":
        case "viber_click":
        case "call_click":
        case "share_viber":
        case "copy_item_code": {
            const itemCode = cleanStr(rawMeta.itemCode, 24);
            const source = cleanStr(rawMeta.source, 32);
            const listingType = cleanStr(rawMeta.listingType, 20);
            if (itemCode) safe.itemCode = itemCode;
            if (source) safe.source = source;
            if (listingType) safe.listingType = listingType;
            break;
        }
        case "store_view": {
            const username = cleanStr(rawMeta.username, 48);
            if (username) safe.username = username;
            break;
        }
        default:
            break;
    }
    return safe;
}

export async function POST(request) {
    try {
        const ua = request.headers.get("user-agent") || "";
        if (!ua || BOT_UA_REGEX.test(ua)) {
            return new NextResponse(null, { status: 204 });
        }

        const rawText = await request.text();
        if (!rawText || rawText.length > 4096) {
            return new NextResponse(null, { status: 204 });
        }

        let body;
        try {
            body = JSON.parse(rawText);
        } catch {
            return new NextResponse(null, { status: 204 });
        }

        const eventName = cleanStr(body?.eventName, 40);
        if (!eventName || !ALLOWED_EVENTS.has(eventName)) {
            return NextResponse.json({ error: "Unsupported event" }, { status: 400 });
        }

        const visitorId = cleanId(body?.visitorId);
        const sessionId = cleanId(body?.sessionId);
        const path = cleanStr(body?.path, 255) || "/";

        if (!visitorId || !sessionId || !path.startsWith("/")) {
            return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
        }

        // Ignore internal admin routes
        if (path.startsWith("/admin")) {
            return new NextResponse(null, { status: 204 });
        }

        if (isRateLimited(visitorId)) {
            return new NextResponse(null, { status: 204 });
        }

        const deviceType = ALLOWED_DEVICES.has(body?.deviceType) ? body.deviceType : "mobile";
        const osFamily = cleanStr(body?.osFamily, 32);
        const referrerHost = cleanStr(body?.referrerHost, 120)?.toLowerCase() || null;
        const productId = cleanStr(body?.productId, 64);
        const storeId = cleanStr(body?.storeId, 64);
        const category = cleanStr(body?.category, 80);
        const isNewVisitor = Boolean(body?.isNewVisitor);
        const isPwa = Boolean(body?.isPwa);
        const meta = sanitizeMeta(eventName, body?.meta);

        const adminSupabase = createAdminSupabase();
        const { error } = await adminSupabase.from("analytics_events").insert({
            event_name: eventName,
            visitor_id: visitorId,
            session_id: sessionId,
            is_new_visitor: isNewVisitor,
            path,
            referrer_host: referrerHost,
            device_type: deviceType,
            os_family: osFamily,
            is_pwa: isPwa,
            product_id: productId,
            store_id: storeId,
            category,
            meta,
        });

        if (error) {
            console.error("[analytics/track] insert failed:", error.message);
        }

        return new NextResponse(null, { status: 204 });
    } catch {
        return new NextResponse(null, { status: 204 });
    }
}
