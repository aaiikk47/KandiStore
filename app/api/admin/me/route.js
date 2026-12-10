import { NextResponse } from "next/server";
import { verifyMasterAdmin } from "@/lib/supabase/verifyAdmin";

export async function GET() {
    const check = await verifyMasterAdmin();
    if (!check.ok) {
        return NextResponse.json(
            {
                isAdmin: false,
                signedIn: Boolean(check.user),
                email: check.user?.email || null,
                error: check.error,
            },
            { status: check.status }
        );
    }

    return NextResponse.json({
        isAdmin: true,
        signedIn: true,
        email: check.user.email,
    });
}
