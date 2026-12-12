import { NextResponse } from "next/server";
import { verifyMasterAdmin } from "@/lib/supabase/verifyAdmin";

const VALID_RANGES = new Set(["today", "7d", "30d", "90d", "all"]);

// Opportunistically roll up completed days & prune raw events >90d at most once per MVT day
let lastRollupDayMvt = null;

function getTodayMvtString() {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Indian/Maldives",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(new Date());
}

export async function GET(request) {
    const check = await verifyMasterAdmin();
    if (!check.ok) {
        return NextResponse.json({ error: check.error }, { status: check.status });
    }

    const { searchParams } = new URL(request.url);
    const rawRange = (searchParams.get("range") || "7d").toLowerCase();
    const range = VALID_RANGES.has(rawRange) ? rawRange : "7d";

    // Run lightweight daily rollup/prune once per MVT day in the background of admin fetch
    const todayMvt = getTodayMvtString();
    if (lastRollupDayMvt !== todayMvt) {
        lastRollupDayMvt = todayMvt;
        check.adminSupabase
            .rpc("srv_rollup_and_prune_analytics", { p_retain_days: 90 })
            .then(({ error }) => {
                if (error) {
                    lastRollupDayMvt = null;
                    console.error("[admin/analytics] rollup warning:", error.message);
                }
            })
            .catch(() => {
                lastRollupDayMvt = null;
            });
    }

    const { data, error } = await check.adminSupabase.rpc("srv_get_admin_analytics", {
        p_range: range,
    });

    if (error) {
        return NextResponse.json(
            { error: error.message || "Failed to load analytics" },
            { status: 500 }
        );
    }

    return NextResponse.json(
        { ok: true, analytics: data },
        {
            headers: {
                "Cache-Control": "no-store, max-age=0",
            },
        }
    );
}
