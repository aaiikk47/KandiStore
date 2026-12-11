"use client";

import Image from "next/image";
import Link from "next/link";
import { useSelector } from "react-redux";
import {
    Bell,
    BellRing,
    BellOff,
    Check,
    CheckCircle2,
    Smartphone,
    ShoppingBag,
    Store,
    UserPlus,
    UserCheck,
    ArrowRight,
} from "lucide-react";
import { useCustomerAlerts } from "@/components/CustomerAlertsContext";

export default function NotifySection() {
    const stores = useSelector((state) => state.marketplace.stores);
    const {
        followedStoreIds,
        pushEnabled,
        notifyAllListings,
        busyStoreIds,
        subscribing,
        isIos,
        isStandalone,
        canInstallPrompt,
        isFollowing,
        toggleFollowStore,
        enableNotifications,
        toggleAllListingsAlerts,
        disableNotifications,
        triggerInstallPrompt,
    } = useCustomerAlerts();

    const activeStores = stores
        .filter((s) => !s.isBanned && s.isActive !== false)
        .slice(0, 4);

    return (
        <section className="px-4 sm:px-6 my-14 max-w-7xl mx-auto">
            <div className="rounded-2xl border border-slate-200/90 bg-[#F6F9FF] p-5 sm:p-8 lg:p-10">
                {/* Top Header */}
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                    <div className="max-w-2xl">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-semibold tracking-wide uppercase">
                            <BellRing className="size-3.5" />
                            <span>Instant Mobile Alerts · No Login Needed</span>
                        </span>
                        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 mt-3">
                            Be the first to get notified on new listings
                        </h2>
                        <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                            Add KandiStore to your phone&apos;s Home Screen and turn on
                            notifications — get pinged the moment new items or announcements drop,
                            or follow only your favorite Kanditheemu sellers.
                        </p>
                    </div>

                    {pushEnabled && (
                        <div className="flex items-center gap-3 self-start lg:self-end shrink-0">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
                                <CheckCircle2 className="size-4 text-emerald-700" />
                                <span>Notifications Active</span>
                            </span>
                            <button
                                type="button"
                                disabled={subscribing}
                                onClick={disableNotifications}
                                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-rose-700 transition-colors disabled:opacity-50"
                            >
                                <BellOff className="size-3.5" />
                                <span>Turn off</span>
                            </button>
                        </div>
                    )}
                </div>

                {/* 2-Step Setup Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 mt-7">
                    {/* Step 1: Add to Home Screen */}
                    <div className="lg:col-span-4 rounded-xl bg-white border border-slate-200/90 p-5 flex flex-col justify-between gap-4">
                        <div>
                            <div className="flex items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                                    <span className="size-5 rounded-full bg-emerald-700 text-white text-[11px] flex items-center justify-center">
                                        1
                                    </span>
                                    <span>STEP 1</span>
                                </span>
                                {isStandalone && (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                        <Check className="size-3" />
                                        <span>Installed</span>
                                    </span>
                                )}
                            </div>

                            <div className="flex items-center gap-2.5 mt-3">
                                <div className="size-10 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shrink-0">
                                    <Smartphone className="size-5" />
                                </div>
                                <h3 className="text-base font-semibold text-slate-950">
                                    Add to Home Screen
                                </h3>
                            </div>

                            <p className="text-xs sm:text-sm text-slate-600 mt-2.5 leading-relaxed">
                                {isStandalone
                                    ? "You're already using KandiStore from your Home Screen. You're ready to enable instant mobile alerts."
                                    : isIos
                                      ? "On iPhone, open KandiStore in Safari, tap Share → Add to Home Screen, then open the app icon."
                                      : "Install KandiStore on your phone's Home Screen for fast 1-tap access and reliable push alerts."}
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={triggerInstallPrompt}
                            className={`w-full py-2.5 px-4 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
                                isStandalone
                                    ? "bg-slate-100 text-slate-700 hover:bg-slate-200"
                                    : "bg-slate-950 hover:bg-slate-800 text-white"
                            }`}
                        >
                            <Smartphone className="size-4" />
                            <span>
                                {isStandalone
                                    ? "View Home Screen Info"
                                    : canInstallPrompt
                                      ? "Install KandiStore App"
                                      : "How to Add to Home Screen"}
                            </span>
                        </button>
                    </div>

                    {/* Step 2: Enable Notifications (All Listings OR Follow Sellers) */}
                    <div className="lg:col-span-8 rounded-xl bg-white border border-slate-200/90 p-5 flex flex-col justify-between gap-5">
                        <div>
                            <div className="flex items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                                    <span className="size-5 rounded-full bg-emerald-700 text-white text-[11px] flex items-center justify-center">
                                        2
                                    </span>
                                    <span>STEP 2 · CHOOSE YOUR ALERTS</span>
                                </span>
                                <span className="text-[11px] text-slate-500">
                                    Change anytime
                                </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mt-3.5">
                                {/* Option A: All New Listings */}
                                <div
                                    className={`rounded-xl p-4 border flex flex-col justify-between gap-3 transition-colors ${
                                        notifyAllListings
                                            ? "bg-emerald-50 border-emerald-300"
                                            : "bg-[#FAFAF9] border-slate-200/90"
                                    }`}
                                >
                                    <div>
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="flex items-center gap-2">
                                                <ShoppingBag className="size-4 text-emerald-700" />
                                                <h4 className="text-sm font-semibold text-slate-950">
                                                    All New Listings
                                                </h4>
                                            </div>
                                            {notifyAllListings && (
                                                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-700 text-white">
                                                    ON
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                                            Get notified every time any seller posts a new item or
                                            announcement on KandiStore.
                                        </p>
                                    </div>

                                    <button
                                        type="button"
                                        disabled={subscribing}
                                        onClick={toggleAllListingsAlerts}
                                        className={`w-full py-2.5 px-3.5 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-transform duration-150 active:scale-[0.98] disabled:opacity-60 ${
                                            notifyAllListings
                                                ? "bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-100"
                                                : "bg-emerald-700 hover:bg-emerald-800 text-white"
                                        }`}
                                    >
                                        {notifyAllListings ? (
                                            <>
                                                <BellRing className="size-4" />
                                                <span>All Listings Alerts ON</span>
                                            </>
                                        ) : (
                                            <>
                                                <Bell className="size-4" />
                                                <span>
                                                    {subscribing
                                                        ? "Enabling..."
                                                        : "Enable All Listings Alerts"}
                                                </span>
                                            </>
                                        )}
                                    </button>
                                </div>

                                {/* Option B: Follow Sellers Only */}
                                <div
                                    className={`rounded-xl p-4 border flex flex-col justify-between gap-3 transition-colors ${
                                        pushEnabled && !notifyAllListings
                                            ? "bg-emerald-50 border-emerald-300"
                                            : "bg-[#FAFAF9] border-slate-200/90"
                                    }`}
                                >
                                    <div>
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="flex items-center gap-2">
                                                <Store className="size-4 text-emerald-700" />
                                                <h4 className="text-sm font-semibold text-slate-950">
                                                    Follow Specific Sellers
                                                </h4>
                                            </div>
                                            {followedStoreIds.length > 0 && (
                                                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700">
                                                    {followedStoreIds.length} followed
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                                            Only get alerts when the shops and sellers you follow
                                            publish something new.
                                        </p>
                                    </div>

                                    {pushEnabled ? (
                                        <Link
                                            href="/shop"
                                            className="w-full py-2.5 px-3.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-900 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                                        >
                                            <span>Browse Sellers to Follow</span>
                                            <ArrowRight className="size-4" />
                                        </Link>
                                    ) : (
                                        <button
                                            type="button"
                                            disabled={subscribing}
                                            onClick={() =>
                                                enableNotifications({ notifyAllListings: false })
                                            }
                                            className="w-full py-2.5 px-3.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-900 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                                        >
                                            <Bell className="size-4 text-emerald-700" />
                                            <span>
                                                {subscribing
                                                    ? "Enabling..."
                                                    : "Enable Follower Alerts"}
                                            </span>
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Quick-follow popular sellers strip */}
                        {activeStores.length > 0 && (
                            <div className="pt-4 border-t border-slate-200/80">
                                <div className="flex items-center justify-between gap-2 mb-2.5">
                                    <p className="text-xs font-semibold text-slate-700">
                                        Quick-follow Kanditheemu sellers
                                    </p>
                                    <Link
                                        href="/shop"
                                        className="text-xs font-semibold text-emerald-700 hover:underline inline-flex items-center gap-1"
                                    >
                                        <span>See all</span>
                                        <ArrowRight className="size-3" />
                                    </Link>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    {activeStores.map((store) => {
                                        const following = isFollowing(store.id);
                                        const busy = Boolean(busyStoreIds[store.id]);
                                        const count = Number(store.followerCount || 0);
                                        return (
                                            <div
                                                key={store.id}
                                                className="flex items-center justify-between gap-2.5 p-2.5 rounded-lg bg-[#FAFAF9] border border-slate-200/80"
                                            >
                                                <Link
                                                    href={`/shop/${store.username}`}
                                                    className="flex items-center gap-2.5 min-w-0 group"
                                                >
                                                    <Image
                                                        src={store.logo || "/logo-website-256.png"}
                                                        alt={store.name}
                                                        width={36}
                                                        height={36}
                                                        className="size-9 rounded-lg object-cover bg-white border border-slate-200 shrink-0"
                                                    />
                                                    <div className="min-w-0">
                                                        <p
                                                            dir="auto"
                                                            className="text-xs font-semibold text-slate-950 truncate group-hover:text-emerald-700"
                                                        >
                                                            {store.name}
                                                        </p>
                                                        <p className="text-[11px] text-slate-500">
                                                            {count}{" "}
                                                            {count === 1 ? "follower" : "followers"}
                                                        </p>
                                                    </div>
                                                </Link>
                                                <button
                                                    type="button"
                                                    disabled={busy}
                                                    onClick={() =>
                                                        toggleFollowStore(store.id, store.name)
                                                    }
                                                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 shrink-0 transition-colors disabled:opacity-60 ${
                                                        following
                                                            ? "bg-emerald-50 border border-emerald-300 text-emerald-800 hover:bg-emerald-100"
                                                            : "bg-emerald-700 hover:bg-emerald-800 text-white"
                                                    }`}
                                                >
                                                    {following ? (
                                                        <>
                                                            <UserCheck className="size-3.5" />
                                                            <span>Following</span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <UserPlus className="size-3.5" />
                                                            <span>Follow</span>
                                                        </>
                                                    )}
                                                </button>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
}
