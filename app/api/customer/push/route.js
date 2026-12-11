import { NextResponse } from "next/server";
import { createAdminSupabase } from "@/lib/supabase/admin";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TOKEN_RE = /^[a-zA-Z0-9_-]{16,128}$/;

export async function POST(request) {
    try {
        const body = await request.json();
        const { followerToken, subscription, notifyAllListings, followStoreId } = body || {};

        const cleanToken = String(followerToken || "").trim();
        const endpoint = String(subscription?.endpoint || "").trim();
        const p256dh = String(subscription?.keys?.p256dh || "").trim();
        const auth = String(subscription?.keys?.auth || "").trim();

        if (!TOKEN_RE.test(cleanToken)) {
            return NextResponse.json({ ok: false, error: "Invalid device token." }, { status: 400 });
        }
        if (
            !endpoint.startsWith("https://") ||
            endpoint.length < 16 ||
            endpoint.length > 2048 ||
            p256dh.length < 16 ||
            auth.length < 8
        ) {
            return NextResponse.json(
                { ok: false, error: "Invalid push subscription payload." },
                { status: 400 }
            );
        }

        const adminSupabase = createAdminSupabase();

        // Preserve existing notify_all_listings preference unless explicitly passed
        let finalNotifyAll = false;
        if (typeof notifyAllListings === "boolean") {
            finalNotifyAll = notifyAllListings;
        } else {
            const { data: existing } = await adminSupabase
                .from("customer_push_subscriptions")
                .select("notify_all_listings")
                .eq("endpoint", endpoint)
                .maybeSingle();
            finalNotifyAll = Boolean(existing?.notify_all_listings);
        }

        const { error: upsertErr } = await adminSupabase
            .from("customer_push_subscriptions")
            .upsert(
                {
                    follower_token: cleanToken,
                    endpoint,
                    p256dh,
                    auth,
                    notify_all_listings: finalNotifyAll,
                },
                { onConflict: "endpoint" }
            );

        if (upsertErr) {
            return NextResponse.json({ ok: false, error: upsertErr.message }, { status: 500 });
        }

        let followerCount = null;
        let followedStoreId = null;

        if (followStoreId && UUID_RE.test(String(followStoreId))) {
            const { data: store } = await adminSupabase
                .from("stores")
                .select("id, is_banned")
                .eq("id", followStoreId)
                .maybeSingle();

            if (store && !store.is_banned) {
                await adminSupabase
                    .from("store_followers")
                    .upsert(
                        { store_id: followStoreId, follower_token: cleanToken },
                        { onConflict: "store_id,follower_token", ignoreDuplicates: true }
                    );
                const { data: refreshed } = await adminSupabase
                    .from("stores")
                    .select("follower_count")
                    .eq("id", followStoreId)
                    .single();
                followerCount = Number(refreshed?.follower_count ?? 0);
                followedStoreId = followStoreId;
            }
        }

        return NextResponse.json({
            ok: true,
            pushEnabled: true,
            notifyAllListings: finalNotifyAll,
            followedStoreId,
            followerCount,
        });
    } catch {
        return NextResponse.json(
            { ok: false, error: "Could not save notification subscription." },
            { status: 400 }
        );
    }
}

export async function PATCH(request) {
    try {
        const body = await request.json();
        const { followerToken, endpoint, notifyAllListings } = body || {};

        const cleanToken = String(followerToken || "").trim();
        if (!TOKEN_RE.test(cleanToken) || typeof notifyAllListings !== "boolean") {
            return NextResponse.json(
                { ok: false, error: "Invalid preference update payload." },
                { status: 400 }
            );
        }

        const adminSupabase = createAdminSupabase();
        let query = adminSupabase
            .from("customer_push_subscriptions")
            .update({ notify_all_listings: notifyAllListings })
            .eq("follower_token", cleanToken);

        if (endpoint) {
            query = query.eq("endpoint", String(endpoint).trim());
        }

        const { error } = await query;
        if (error) {
            return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
        }

        return NextResponse.json({
            ok: true,
            notifyAllListings,
        });
    } catch {
        return NextResponse.json(
            { ok: false, error: "Could not update notification preference." },
            { status: 400 }
        );
    }
}

export async function DELETE(request) {
    try {
        const body = await request.json().catch(() => ({}));
        const { followerToken, endpoint } = body || {};

        const cleanToken = String(followerToken || "").trim();
        const cleanEndpoint = String(endpoint || "").trim();

        if (!TOKEN_RE.test(cleanToken) && !cleanEndpoint) {
            return NextResponse.json(
                { ok: false, error: "Missing subscription identifier." },
                { status: 400 }
            );
        }

        const adminSupabase = createAdminSupabase();
        let query = adminSupabase.from("customer_push_subscriptions").delete();
        if (cleanEndpoint) {
            query = query.eq("endpoint", cleanEndpoint);
        } else {
            query = query.eq("follower_token", cleanToken);
        }

        const { error } = await query;
        if (error) {
            return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
        }

        return NextResponse.json({ ok: true, pushEnabled: false, notifyAllListings: false });
    } catch {
        return NextResponse.json(
            { ok: false, error: "Could not disable notifications." },
            { status: 400 }
        );
    }
}
