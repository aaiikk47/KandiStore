import { NextResponse } from "next/server";
import { verifyMasterAdmin } from "@/lib/supabase/verifyAdmin";

export async function GET() {
    const check = await verifyMasterAdmin();
    if (!check.ok) {
        return NextResponse.json({ error: check.error }, { status: check.status });
    }

    const { data, error } = await check.adminSupabase.rpc("srv_list_master_admins");
    if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ admins: data || [] });
}

export async function POST(request) {
    const check = await verifyMasterAdmin();
    if (!check.ok) {
        return NextResponse.json({ error: check.error }, { status: check.status });
    }

    try {
        const body = await request.json();
        const email = String(body?.email || "").trim().toLowerCase();

        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return NextResponse.json(
                { error: "Please enter a valid Gmail or email address." },
                { status: 400 }
            );
        }

        const { data, error } = await check.adminSupabase.rpc("srv_add_master_admin", {
            p_email: email,
            p_added_by: check.user.email,
        });

        if (error) {
            return NextResponse.json({ error: error.message }, { status: 400 });
        }

        return NextResponse.json({ ok: true, admin: data?.[0] || { email, is_primary: false } });
    } catch {
        return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
    }
}

export async function DELETE(request) {
    const check = await verifyMasterAdmin();
    if (!check.ok) {
        return NextResponse.json({ error: check.error }, { status: check.status });
    }

    try {
        const body = await request.json();
        const email = String(body?.email || "").trim().toLowerCase();

        if (!email) {
            return NextResponse.json({ error: "Missing email address" }, { status: 400 });
        }

        const { error } = await check.adminSupabase.rpc("srv_remove_master_admin", {
            p_email: email,
        });

        if (error) {
            return NextResponse.json({ error: error.message }, { status: 400 });
        }

        return NextResponse.json({ ok: true });
    } catch {
        return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
    }
}
