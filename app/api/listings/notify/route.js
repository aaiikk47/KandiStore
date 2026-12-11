import { NextResponse } from "next/server";
import * as webpush from "web-push";
import { createServerSupabase } from "@/lib/supabase/server";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { formatPriceMVR } from "@/lib/kanditheemu";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function configureVapid() {
    const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    const privateKey = process.env.VAPID_PRIVATE_KEY;
    const subject = process.env.VAPID_SUBJECT || "mailto:mhd.aaiikk@gmail.com";
    if (publicKey && privateKey) {
        webpush.setVapidDetails(subject, publicKey, privateKey);
        return true;
    }
    return false;
}

export async function POST(request) {
    try {
        const supabase = await createServerSupabase();
        const {
            data: { user },
            error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
            return NextResponse.json({ ok: false, error: "Sign in required." }, { status: 401 });
        }

        const body = await request.json();
        const { productId } = body || {};

        if (!productId || !UUID_RE.test(String(productId))) {
            return NextResponse.json({ ok: false, error: "Invalid listing ID." }, { status: 400 });
        }

        if (!configureVapid()) {
            return NextResponse.json({ ok: true, sent: 0, total: 0 });
        }

        const adminSupabase = createAdminSupabase();

        // Verify ownership & active listing server-side
        const { data: product, error: prodErr } = await adminSupabase
            .from("products")
            .select(
                "id, store_id, user_id, item_code, listing_type, name, price, is_hidden, in_stock, stores!inner(id, name, username, is_banned)"
            )
            .eq("id", productId)
            .single();

        if (prodErr || !product) {
            return NextResponse.json({ ok: false, error: "Listing not found." }, { status: 404 });
        }

        if (product.user_id !== user.id) {
            return NextResponse.json({ ok: false, error: "Forbidden." }, { status: 403 });
        }

        if (product.is_hidden || product.stores?.is_banned) {
            return NextResponse.json({ ok: true, sent: 0, total: 0 });
        }

        // Gather all recipients: (1) notify_all_listings = true, (2) followers of this store
        const [{ data: globalSubs }, { data: storeFollowers }] = await Promise.all([
            adminSupabase
                .from("customer_push_subscriptions")
                .select("id, endpoint, p256dh, auth")
                .eq("notify_all_listings", true),
            adminSupabase
                .from("store_followers")
                .select("follower_token")
                .eq("store_id", product.store_id),
        ]);

        let followerSubs = [];
        const tokens = (storeFollowers || []).map((f) => f.follower_token);
        if (tokens.length > 0) {
            const { data: fSubs } = await adminSupabase
                .from("customer_push_subscriptions")
                .select("id, endpoint, p256dh, auth")
                .in("follower_token", tokens);
            followerSubs = fSubs || [];
        }

        // Deduplicate by endpoint so a user who follows the seller AND enabled all listings gets 1 alert
        const uniqueByEndpoint = new Map();
        for (const sub of [...(globalSubs || []), ...followerSubs]) {
            if (sub?.endpoint && !uniqueByEndpoint.has(sub.endpoint)) {
                uniqueByEndpoint.set(sub.endpoint, sub);
            }
        }

        const recipients = Array.from(uniqueByEndpoint.values());
        if (recipients.length === 0) {
            return NextResponse.json({ ok: true, sent: 0, total: 0 });
        }

        const storeName = product.stores?.name || "KandiStore";
        const isAnnouncement = product.listing_type === "ANNOUNCEMENT";
        const title = isAnnouncement
            ? `Announcement · ${storeName}`
            : `New Listing · ${storeName}`;
        const priceTag =
            !isAnnouncement && product.price !== null && product.price !== undefined
                ? ` · ${formatPriceMVR(product.price)}`
                : "";
        const payload = JSON.stringify({
            title,
            body: `${product.name}${priceTag}`,
            tag: `listing-${product.id}`,
            url: `/product/${product.id}`,
        });

        let sent = 0;
        const expiredIds = [];
        const CHUNK_SIZE = 25;

        for (let i = 0; i < recipients.length; i += CHUNK_SIZE) {
            const chunk = recipients.slice(i, i + CHUNK_SIZE);
            const results = await Promise.allSettled(
                chunk.map((sub) =>
                    webpush.sendNotification(
                        {
                            endpoint: sub.endpoint,
                            keys: { p256dh: sub.p256dh, auth: sub.auth },
                        },
                        payload
                    )
                )
            );

            results.forEach((res, idx) => {
                if (res.status === "fulfilled") {
                    sent += 1;
                } else {
                    const statusCode = res.reason?.statusCode;
                    if (statusCode === 404 || statusCode === 410) {
                        expiredIds.push(chunk[idx].id);
                    }
                }
            });
        }

        if (expiredIds.length > 0) {
            await adminSupabase
                .from("customer_push_subscriptions")
                .delete()
                .in("id", expiredIds);
        }

        return NextResponse.json({
            ok: true,
            sent,
            total: recipients.length,
        });
    } catch {
        return NextResponse.json(
            { ok: false, error: "Could not send listing notifications." },
            { status: 500 }
        );
    }
}
