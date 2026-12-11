import { NextResponse } from "next/server";
import { createAdminSupabase } from "@/lib/supabase/admin";

const TOKEN_RE = /^[a-zA-Z0-9_-]{16,128}$/;

export async function GET(request) {
    try {
        const { searchParams } = new URL(request.url);
        const cleanToken = String(searchParams.get("followerToken") || "").trim();
        const endpoint = String(searchParams.get("endpoint") || "").trim();

        if (!TOKEN_RE.test(cleanToken)) {
            return NextResponse.json({
                ok: true,
                followedStoreIds: [],
                pushEnabled: false,
                notifyAllListings: false,
            });
        }

        const adminSupabase = createAdminSupabase();

        const [{ data: follows }, { data: subs }] = await Promise.all([
            adminSupabase
                .from("store_followers")
                .select("store_id")
                .eq("follower_token", cleanToken),
            endpoint
                ? adminSupabase
                      .from("customer_push_subscriptions")
                      .select("id, notify_all_listings")
                      .eq("endpoint", endpoint)
                : adminSupabase
                      .from("customer_push_subscriptions")
                      .select("id, notify_all_listings")
                      .eq("follower_token", cleanToken),
        ]);

        const followedStoreIds = (follows || []).map((f) => f.store_id);
        const subList = subs || [];
        const pushEnabled = subList.length > 0;
        const notifyAllListings = subList.some((s) => Boolean(s.notify_all_listings));

        return NextResponse.json({
            ok: true,
            followedStoreIds,
            pushEnabled,
            notifyAllListings,
        });
    } catch {
        return NextResponse.json(
            { ok: false, error: "Could not load notification preferences." },
            { status: 500 }
        );
    }
}
