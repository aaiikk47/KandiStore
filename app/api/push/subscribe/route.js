import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

export async function POST(request) {
    try {
        const supabase = await createServerSupabase();
        const {
            data: { user },
            error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
            return NextResponse.json({ ok: false, error: "Sign in required" }, { status: 401 });
        }

        const body = await request.json();
        const { storeId, subscription } = body || {};
        const endpoint = subscription?.endpoint;
        const p256dh = subscription?.keys?.p256dh;
        const auth = subscription?.keys?.auth;

        if (!storeId || !endpoint || !p256dh || !auth) {
            return NextResponse.json(
                { ok: false, error: "Missing storeId or push subscription keys" },
                { status: 400 }
            );
        }

        // RLS enforces that storeId belongs to (select auth.uid()) and user_id = (select auth.uid())
        const { error } = await supabase.from("push_subscriptions").upsert(
            {
                store_id: storeId,
                user_id: user.id,
                endpoint,
                p256dh,
                auth,
            },
            { onConflict: "endpoint" }
        );

        if (error) {
            return NextResponse.json({ ok: false, error: error.message }, { status: 403 });
        }

        return NextResponse.json({
            ok: true,
            message: "Mobile push notifications enabled for your store.",
        });
    } catch {
        return NextResponse.json(
            { ok: false, error: "Invalid push subscription payload" },
            { status: 400 }
        );
    }
}
