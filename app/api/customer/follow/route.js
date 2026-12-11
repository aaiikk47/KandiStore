import { NextResponse } from "next/server";
import { createAdminSupabase } from "@/lib/supabase/admin";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TOKEN_RE = /^[a-zA-Z0-9_-]{16,128}$/;

export async function POST(request) {
    try {
        const body = await request.json();
        const { storeId, followerToken, action = "toggle" } = body || {};

        if (!storeId || !UUID_RE.test(String(storeId))) {
            return NextResponse.json({ ok: false, error: "Invalid seller ID." }, { status: 400 });
        }
        const cleanToken = String(followerToken || "").trim();
        if (!TOKEN_RE.test(cleanToken)) {
            return NextResponse.json(
                { ok: false, error: "Invalid device token." },
                { status: 400 }
            );
        }

        const adminSupabase = createAdminSupabase();

        const { data: store, error: storeErr } = await adminSupabase
            .from("stores")
            .select("id, is_banned, follower_count")
            .eq("id", storeId)
            .single();

        if (storeErr || !store) {
            return NextResponse.json({ ok: false, error: "Seller not found." }, { status: 404 });
        }
        if (store.is_banned) {
            return NextResponse.json(
                { ok: false, error: "This seller profile is not active." },
                { status: 400 }
            );
        }

        const { data: existing } = await adminSupabase
            .from("store_followers")
            .select("id")
            .eq("store_id", storeId)
            .eq("follower_token", cleanToken)
            .maybeSingle();

        const shouldFollow =
            action === "follow" ? true : action === "unfollow" ? false : !existing;

        if (shouldFollow && !existing) {
            const { error: insertErr } = await adminSupabase
                .from("store_followers")
                .upsert(
                    { store_id: storeId, follower_token: cleanToken },
                    { onConflict: "store_id,follower_token", ignoreDuplicates: true }
                );
            if (insertErr) {
                return NextResponse.json(
                    { ok: false, error: insertErr.message },
                    { status: 500 }
                );
            }
        } else if (!shouldFollow && existing) {
            const { error: delErr } = await adminSupabase
                .from("store_followers")
                .delete()
                .eq("store_id", storeId)
                .eq("follower_token", cleanToken);
            if (delErr) {
                return NextResponse.json({ ok: false, error: delErr.message }, { status: 500 });
            }
        }

        const { data: refreshed } = await adminSupabase
            .from("stores")
            .select("follower_count")
            .eq("id", storeId)
            .single();

        return NextResponse.json({
            ok: true,
            following: shouldFollow,
            followerCount: Number(refreshed?.follower_count ?? store.follower_count ?? 0),
        });
    } catch {
        return NextResponse.json(
            { ok: false, error: "Could not update follow status." },
            { status: 500 }
        );
    }
}
