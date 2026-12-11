import { NextResponse } from "next/server";
import { verifyMasterAdmin } from "@/lib/supabase/verifyAdmin";

export async function GET() {
    const check = await verifyMasterAdmin();
    if (!check.ok) {
        return NextResponse.json({ error: check.error }, { status: check.status });
    }

    const { data: stores, error: storesError } = await check.adminSupabase
        .from("stores")
        .select("*")
        .order("created_at", { ascending: false });

    if (storesError) {
        return NextResponse.json({ error: storesError.message }, { status: 500 });
    }

    const { data: products } = await check.adminSupabase
        .from("products")
        .select("id, store_id");

    const counts = {};
    for (const p of products || []) {
        counts[p.store_id] = (counts[p.store_id] || 0) + 1;
    }

    return NextResponse.json({
        stores: (stores || []).map((s) => ({
            ...s,
            listing_count: Math.max(Number(s.total_listings_ever || 0), counts[s.id] || 0),
        })),
    });
}

export async function PATCH(request) {
    const check = await verifyMasterAdmin();
    if (!check.ok) {
        return NextResponse.json({ error: check.error }, { status: check.status });
    }

    try {
        const body = await request.json();
        const { storeId, isBanned, bannedReason } = body || {};

        if (!storeId || typeof isBanned !== "boolean") {
            return NextResponse.json({ error: "Missing storeId or isBanned flag" }, { status: 400 });
        }

        const { data, error } = await check.adminSupabase
            .from("stores")
            .update({
                is_banned: isBanned,
                is_active: !isBanned,
                banned_reason: isBanned
                    ? String(bannedReason || "Violated KandiStore community rules").slice(0, 240)
                    : null,
            })
            .eq("id", storeId)
            .select()
            .single();

        if (error) {
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        return NextResponse.json({ ok: true, store: data });
    } catch {
        return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
    }
}
