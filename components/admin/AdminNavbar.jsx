"use client";

import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

const AdminNavbar = ({ adminEmail }) => {
    const handleSignOut = async () => {
        const supabase = createClient();
        await supabase.auth.signOut();
        window.location.href = "/auth?next=/admin/stores";
    };

    return (
        <div className="flex items-center justify-between px-4 sm:px-8 py-3 border-b border-slate-200 bg-white shrink-0">
            <Link href="/" className="flex items-center gap-2.5">
                <img
                    src="/logo-website-256.png"
                    alt="KandiStore"
                    width={34}
                    height={34}
                    className="size-8.5 object-contain shrink-0"
                />
                <div className="leading-tight">
                    <p className="text-base font-bold text-slate-900">
                        Kandi<span className="text-emerald-600">Store</span>
                    </p>
                    <p className="text-[11px] text-rose-600 font-semibold -mt-0.5">
                        Master Admin
                    </p>
                </div>
            </Link>
            <div className="flex items-center gap-3">
                {adminEmail && (
                    <span className="hidden md:inline text-xs text-slate-500">{adminEmail}</span>
                )}
                <Link
                    href="/"
                    className="text-xs sm:text-sm font-medium text-slate-600 hover:text-emerald-700"
                >
                    Marketplace
                </Link>
                {adminEmail && (
                    <button
                        type="button"
                        onClick={handleSignOut}
                        className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700"
                    >
                        Sign Out
                    </button>
                )}
            </div>
        </div>
    );
};

export default AdminNavbar;
