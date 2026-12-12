import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { createAdminSupabase } from "@/lib/supabase/admin";

export async function GET(request) {
    const supabase = await createServerSupabase();
    const {
        data: { user },
        error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
        return NextResponse.json({ error: "Sign in required" }, { status: 401 });
    }

    const adminSupabase = createAdminSupabase();
    const { data: store, error: storeError } = await adminSupabase
        .from("stores")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();

    if (storeError) {
        return NextResponse.json({ error: storeError.message }, { status: 500 });
    }

    if (!store?.id) {
        return NextResponse.json({ error: "Store not found" }, { status: 404 });
    }

    const { searchParams } = new URL(request.url);
    const parsedDays = Number(searchParams.get("days") || 7);
    const days = parsedDays === 30 ? 30 : 7;

    const { data, error } = await adminSupabase.rpc("srv_get_store_analytics", {
        p_store_id: store.id,
        p_days: days,
    });

    if (error) {
        return NextResponse.json(
            { error: error.message || "Failed to load store insights" },
            { status: 500 }
        );
    }

    return NextResponse.json(
        { ok: true, insights: data },
        {
            headers: {
                "Cache-Control": "no-store, max-age=0",
            },
        }
    );
}
