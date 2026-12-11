"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import StoreNavbar from "./StoreNavbar";
import StoreSidebar from "./StoreSidebar";
import AppIcon from "@/components/AppIcon";
import { createClient } from "@/lib/supabase/client";
import {
    setAuthUser,
    setCurrentSellerStoreId,
} from "@/lib/features/marketplace/marketplaceSlice";

const StoreLayout = ({ children }) => {
    const router = useRouter();
    const dispatch = useDispatch();
    const stores = useSelector((state) => state.marketplace.stores);
    const currentSellerStoreId = useSelector((state) => state.marketplace.currentSellerStoreId);
    const authUser = useSelector((state) => state.marketplace.authUser);
    const authLoaded = useSelector((state) => state.marketplace.authLoaded);

    const handleSignOut = async (redirectTo = "/") => {
        const supabase = createClient();
        await supabase.auth.signOut();
        dispatch(setAuthUser(null));
        dispatch(setCurrentSellerStoreId(null));
        router.push(redirectTo);
        router.refresh();
    };

    if (!authLoaded) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[#FAFAF9] text-sm text-slate-500">
                Loading Seller Dashboard...
            </div>
        );
    }

    if (!authUser) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center text-center px-6 bg-[#FAFAF9]">
                <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 shadow-xs">
                    <div className="size-12 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto mb-4">
                        <AppIcon name="shop" size={24} color="emerald" />
                    </div>
                    <h1 className="text-xl font-bold text-slate-950">Sign In to Your Seller Hub</h1>
                    <p className="text-sm text-slate-600 mt-2">
                        Sign in with Google or email to manage your KandiStore listings, mark items
                        sold out, and view orders.
                    </p>
                    <Link
                        href="/auth?next=/store"
                        className="mt-6 w-full inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold"
                    >
                        <span>Sign In / Create Free Account</span>
                        <AppIcon name="arrow-right" size={15} color="white" />
                    </Link>
                    <Link
                        href="/"
                        className="block mt-3 text-xs font-medium text-slate-500 hover:text-slate-800"
                    >
                        Back to KandiStore
                    </Link>
                </div>
            </div>
        );
    }

    const storeInfo = stores.find(
        (s) => s.id === currentSellerStoreId || s.userId === authUser.id
    );

    if (!storeInfo) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center text-center px-6 bg-[#FAFAF9]">
                <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 shadow-xs">
                    <h1 className="text-2xl font-bold text-slate-950">No Seller Profile Yet</h1>
                    <p className="text-sm text-slate-500 mt-2">
                        Signed in as <strong>{authUser.email}</strong>. Set up your free KandiStore
                        seller profile in 1 minute to start publishing immediately.
                    </p>
                    <Link
                        href="/create-store"
                        className="bg-emerald-700 hover:bg-emerald-800 text-white inline-flex items-center justify-center gap-2 mt-6 px-6 py-2.5 rounded-lg text-sm font-semibold w-full"
                    >
                        <span>Create Free Seller Profile</span>
                        <AppIcon name="arrow-right" size={16} color="white" />
                    </Link>
                    <div className="mt-3 flex items-center justify-center gap-2">
                        <button
                            type="button"
                            onClick={() => handleSignOut("/auth?next=/create-store")}
                            className="flex-1 py-2 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold"
                        >
                            Switch Account
                        </button>
                        <button
                            type="button"
                            onClick={() => handleSignOut("/")}
                            className="flex-1 py-2 px-3 rounded-lg border border-rose-200 bg-rose-50/70 hover:bg-rose-100 text-rose-700 text-xs font-semibold"
                        >
                            Sign Out
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    if (storeInfo.isBanned) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center text-center px-6 bg-slate-50">
                <div className="max-w-md bg-white border border-rose-200 rounded-2xl p-8">
                    <div className="flex justify-center mb-3">
                        <AppIcon name="ban" size={36} color="rose" />
                    </div>
                    <h1 className="text-xl font-bold text-rose-900">Seller Account Banned</h1>
                    <p className="text-sm text-slate-600 mt-2">
                        Your seller profile (<strong>{storeInfo.name}</strong>) has been suspended by
                        the Master Admin. Reason:{" "}
                        <span className="font-medium text-rose-700">
                            {storeInfo.bannedReason || "Community rules violation"}
                        </span>
                        .
                    </p>
                    <Link
                        href="/"
                        className="inline-flex items-center gap-2 mt-6 px-5 py-2.5 rounded-lg bg-slate-950 text-white text-sm font-semibold"
                    >
                        Back to Marketplace
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="flex flex-col min-h-screen sm:h-screen bg-[#FAFAF9]">
            <StoreNavbar storeInfo={storeInfo} />
            <div className="flex flex-col sm:flex-row flex-1 items-stretch sm:overflow-hidden">
                <StoreSidebar storeInfo={storeInfo} />
                <main className="flex-1 p-4 pb-[calc(7.5rem+env(safe-area-inset-bottom,0px))] sm:p-8 sm:pb-8 sm:overflow-y-auto">
                    {children}
                </main>
            </div>
        </div>
    );
};

export default StoreLayout;
