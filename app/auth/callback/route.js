import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

export async function GET(request) {
    const { searchParams, origin } = new URL(request.url);
    const code = searchParams.get("code");
    const nextParam = searchParams.get("next");

    if (code) {
        const supabase = await createServerSupabase();
        const { data, error } = await supabase.auth.exchangeCodeForSession(code);
        if (!error) {
            if (nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")) {
                return NextResponse.redirect(`${origin}${nextParam}`);
            }
            // Default: send to Seller Setup (/create-store) if user has no store yet
            const userId = data?.user?.id;
            if (userId) {
                const { data: existingStore } = await supabase
                    .from("stores")
                    .select("id")
                    .eq("user_id", userId)
                    .maybeSingle();
                return NextResponse.redirect(`${origin}${existingStore ? "/store" : "/create-store"}`);
            }
            return NextResponse.redirect(`${origin}/create-store`);
        }
    }

    return NextResponse.redirect(`${origin}/auth?error=auth_callback_failed`);
}
