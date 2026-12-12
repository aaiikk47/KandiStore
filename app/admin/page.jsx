"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSelector } from "react-redux";
import AppIcon from "@/components/AppIcon";
import AdminAnalyticsSection from "@/components/admin/AdminAnalyticsSection";
import { createClient } from "@/lib/supabase/client";
import { formatPriceMVR, formatTimeAgo, getBusinessTypeMeta } from "@/lib/kanditheemu";

export default function AdminDashboard() {
    const stores = useSelector((state) => state.marketplace.stores);
    const products = useSelector((state) => state.product.list);
    const buyNowRequests = useSelector((state) => state.marketplace.buyNowRequests);
    const [globalTotalListings, setGlobalTotalListings] = useState(null);

    useEffect(() => {
        let cancelled = false;
        const supabase = createClient();
        supabase
            .from("site_metrics")
            .select("total_listings_ever")
            .eq("id", "global")
            .maybeSingle()
            .then(({ data }) => {
                if (!cancelled && data && typeof data.total_listings_ever === "number") {
                    setGlobalTotalListings(data.total_listings_ever);
                }
            });
        return () => {
            cancelled = true;
        };
    }, [products.length]);

    const activeSellers = stores.filter((s) => !s.isBanned);
    const bannedSellers = stores.filter((s) => s.isBanned);
    const activeListings = products.filter((p) => !p.isHidden && p.inStock);
    const totalListingsEver =
        globalTotalListings !== null
            ? Math.max(globalTotalListings, products.length)
            : products.length;

    const stats = [
        {
            title: "Active Sellers",
            value: activeSellers.length,
            icon: "shop",
            color: "emerald",
        },
        {
            title: "Total Listings",
            value: totalListingsEver,
            icon: "box",
            color: "blue",
        },
        {
            title: "Active Items",
            value: activeListings.length,
            icon: "check",
            color: "emerald",
        },
        {
            title: "Banned Sellers",
            value: bannedSellers.length,
            icon: "ban",
            color: "rose",
        },
    ];

    const recentSellers = stores
        .slice()
        .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
        .slice(0, 5);

    const recentListings = products
        .slice()
        .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
        .slice(0, 5);

    return (
        <div className="max-w-5xl space-y-6 pb-16">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-950">
                        Master Admin Overview
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                        Community health, registered sellers, and latest KandiStore activity.
                    </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                    <Link
                        href="/admin/analytics"
                        className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 active:scale-[0.98] text-white text-xs sm:text-sm font-semibold transition-transform duration-150"
                    >
                        <AppIcon name="dashboard" size={15} color="white" />
                        <span>Analytics</span>
                    </Link>
                    <Link
                        href="/admin/stores"
                        className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs sm:text-sm font-semibold transition-colors duration-150"
                    >
                        <AppIcon name="shop" size={15} color="emerald" />
                        <span>All Sellers</span>
                    </Link>
                    <Link
                        href="/admin/admins"
                        className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs sm:text-sm font-semibold transition-colors duration-150"
                    >
                        <AppIcon name="shield" size={15} color="emerald" />
                        <span>Admins</span>
                    </Link>
                </div>
            </div>

            {/* Mobile-First 2x2 Stats Grid (No Total Revenue) */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                {stats.map((card) => (
                    <div
                        key={card.title}
                        className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-4 flex items-center justify-between gap-2"
                    >
                        <div className="min-w-0">
                            <p className="text-[11px] sm:text-xs font-medium text-slate-500 truncate">
                                {card.title}
                            </p>
                            <p className="text-xl sm:text-2xl font-bold text-slate-950 mt-1">
                                {card.value}
                            </p>
                        </div>
                        <div className="size-9 sm:size-10 rounded-lg bg-slate-50 border border-slate-200/80 flex items-center justify-center shrink-0">
                            <AppIcon name={card.icon} size={18} color={card.color} />
                        </div>
                    </div>
                ))}
            </div>

            {/* Website Analytics Section (DAU / WAU / MAU, Trend Chart & Buyer Actions) */}
            <AdminAnalyticsSection />

            {/* Activity Summary Strip */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <div className="size-10 rounded-lg bg-emerald-50 border border-emerald-200/80 flex items-center justify-center shrink-0">
                        <AppIcon name="shopping-bag" size={18} color="emerald" />
                    </div>
                    <div>
                        <p className="text-sm font-semibold text-slate-900">
                            {buyNowRequests.length} Total Buy Now{" "}
                            {buyNowRequests.length === 1 ? "Request" : "Requests"}
                        </p>
                        <p className="text-xs text-slate-500">
                            Direct buyer-to-seller inquiries submitted across KandiStore.
                        </p>
                    </div>
                </div>
                <Link
                    href="/shop"
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 shrink-0"
                >
                    <span>Open Marketplace</span>
                    <AppIcon name="external-link" size={13} color="slate" />
                </Link>
            </div>

            {/* Two-Column Mobile-Stacked Lists: Recent Sellers + Recent Listings */}
            <div className="grid lg:grid-cols-2 gap-4 sm:gap-6">
                {/* Recent Sellers */}
                <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
                    <div className="flex items-center justify-between">
                        <h2 className="font-semibold text-slate-950 text-sm sm:text-base">
                            Recent Sellers
                        </h2>
                        <Link
                            href="/admin/stores"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
                        >
                            <span>Manage</span>
                            <AppIcon name="arrow-right" size={12} color="emerald" />
                        </Link>
                    </div>

                    {recentSellers.length === 0 ? (
                        <p className="text-xs sm:text-sm text-slate-500 py-6 text-center">
                            No sellers registered yet.
                        </p>
                    ) : (
                        <div className="space-y-2.5">
                            {recentSellers.map((seller) => {
                                const biz = getBusinessTypeMeta(seller.businessType);
                                return (
                                    <div
                                        key={seller.id}
                                        className="p-3 rounded-xl bg-[#FAFAF9] border border-slate-200/80 flex items-center justify-between gap-3"
                                    >
                                        <div className="flex items-center gap-2.5 min-w-0">
                                            <Image
                                                src={seller.logo || "/logo-website-256.png"}
                                                alt={seller.name}
                                                width={36}
                                                height={36}
                                                className="size-9 rounded-lg object-contain bg-white p-0.5 border border-slate-200 shrink-0"
                                            />
                                            <div className="min-w-0">
                                                <p
                                                    dir="auto"
                                                    className="text-xs sm:text-sm font-semibold text-slate-900 truncate"
                                                >
                                                    {seller.name}
                                                </p>
                                                <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                                    <span
                                                        className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${biz.badgeClass}`}
                                                    >
                                                        {biz.label.split(" / ")[0]}
                                                    </span>
                                                    {seller.contact && (
                                                        <span className="text-[11px] text-slate-500 truncate">
                                                            {seller.contact}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                        <span
                                            className={`text-[10px] font-semibold px-2 py-0.5 rounded shrink-0 ${
                                                seller.isBanned
                                                    ? "bg-rose-50 text-rose-700 border border-rose-200"
                                                    : "bg-emerald-50 text-emerald-800 border border-emerald-200"
                                            }`}
                                        >
                                            {seller.isBanned ? "Banned" : "Active"}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Recent Listings */}
                <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
                    <div className="flex items-center justify-between">
                        <h2 className="font-semibold text-slate-950 text-sm sm:text-base">
                            Latest Listings
                        </h2>
                        <Link
                            href="/shop"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
                        >
                            <span>View all</span>
                            <AppIcon name="arrow-right" size={12} color="emerald" />
                        </Link>
                    </div>

                    {recentListings.length === 0 ? (
                        <p className="text-xs sm:text-sm text-slate-500 py-6 text-center">
                            No listings posted yet.
                        </p>
                    ) : (
                        <div className="space-y-2.5">
                            {recentListings.map((item) => (
                                <Link
                                    key={item.id}
                                    href={`/product/${item.id}`}
                                    className="p-3 rounded-xl bg-[#FAFAF9] border border-slate-200/80 hover:border-emerald-300 flex items-center justify-between gap-3 transition-colors"
                                >
                                    <div className="min-w-0">
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-950 text-white">
                                                {item.itemCode}
                                            </span>
                                            <span className="text-[11px] text-slate-400">
                                                {formatTimeAgo(item.createdAt)}
                                            </span>
                                        </div>
                                        <p
                                            dir="auto"
                                            className="text-xs sm:text-sm font-semibold text-slate-900 truncate mt-1"
                                        >
                                            {item.name}
                                        </p>
                                    </div>
                                    <span className="text-xs font-bold text-emerald-700 shrink-0">
                                        {item.listingType === "ANNOUNCEMENT"
                                            ? "Notice"
                                            : formatPriceMVR(item.price)}
                                    </span>
                                </Link>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
