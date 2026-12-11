"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AdminNavbar from "./AdminNavbar";
import AdminSidebar from "./AdminSidebar";
import AppIcon from "@/components/AppIcon";
import { createClient } from "@/lib/supabase/client";

const AdminLayout = ({ children }) => {
    const [status, setStatus] = useState({ loading: true, isAdmin: false, signedIn: false, email: null, error: null });

    useEffect(() => {
        let active = true;
        fetch("/api/admin/me", { cache: "no-store" })
            .then(async (res) => {
                const data = await res.json().catch(() => ({}));
                if (!active) return;
                setStatus({
                    loading: false,
                    isAdmin: Boolean(data.isAdmin && res.ok),
                    signedIn: Boolean(data.signedIn),
                    email: data.email || null,
                    error: data.error || null,
                });
            })
            .catch(() => {
                if (!active) return;
                setStatus({ loading: false, isAdmin: false, signedIn: false, email: null, error: "Could not verify admin session" });
            });
        return () => {
            active = false;
        };
    }, []);

    const handleSignOut = async () => {
        const supabase = createClient();
        await supabase.auth.signOut();
        window.location.href = "/auth?next=/admin/stores";
    };

    if (status.loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[#FAFAF9] text-sm text-slate-500">
                Verifying Master Admin access...
            </div>
        );
    }

    if (!status.isAdmin) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-[#FAFAF9] px-4 text-center">
                <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 shadow-xs">
                    <div className="size-12 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center mx-auto mb-4">
                        <AppIcon name="shield-warning" size={24} color="rose" />
                    </div>
                    <h1 className="text-xl font-bold text-slate-950">
                        {status.signedIn ? "Master Admin Access Required" : "Sign In for Master Admin"}
                    </h1>
                    <p className="text-sm text-slate-600 mt-2">
                        {status.signedIn ? (
                            <>
                                Signed in as <strong>{status.email}</strong>, which is not on the
                                authorized KandiStore Master Admin list.
                            </>
                        ) : (
                            <>
                                Sign in with an authorized Master Admin Gmail to moderate sellers
                                and manage admins.
                            </>
                        )}
                    </p>
                    <div className="mt-6 flex flex-col gap-2.5">
                        {!status.signedIn ? (
                            <Link
                                href="/auth?next=/admin"
                                className="w-full py-2.5 px-5 rounded-lg bg-slate-950 hover:bg-slate-800 text-white text-sm font-semibold"
                            >
                                Sign In with Authorized Gmail
                            </Link>
                        ) : (
                            <button
                                type="button"
                                onClick={handleSignOut}
                                className="w-full py-2.5 px-5 rounded-lg bg-slate-950 hover:bg-slate-800 text-white text-sm font-semibold"
                            >
                                Switch Account
                            </button>
                        )}
                        <Link
                            href="/"
                            className="w-full py-2 text-xs font-medium text-slate-500 hover:text-slate-800"
                        >
                            Back to KandiStore
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="flex flex-col min-h-screen sm:h-screen bg-[#FAFAF9]">
            <AdminNavbar adminEmail={status.email} />
            <div className="flex flex-col sm:flex-row flex-1 items-stretch sm:overflow-hidden">
                <AdminSidebar />
                <main className="flex-1 p-4 pb-[calc(7.5rem+env(safe-area-inset-bottom,0px))] sm:p-8 sm:pb-8 sm:overflow-y-auto">
                    {children}
                </main>
            </div>
        </div>
    );
};

export default AdminLayout;
