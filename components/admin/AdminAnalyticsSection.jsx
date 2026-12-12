"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
    Activity,
    ArrowRight,
    BarChart3,
    Eye,
    RefreshCw,
    TrendingDown,
    TrendingUp,
    Users,
} from "lucide-react";

const RANGE_OPTIONS = [
    { value: "today", label: "Today" },
    { value: "7d", label: "7D" },
    { value: "30d", label: "30D" },
    { value: "90d", label: "90D" },
];

function DeltaBadge({ value }) {
    const num = Number(value || 0);
    if (!Number.isFinite(num) || num === 0) {
        return (
            <span className="inline-flex items-center text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                0%
            </span>
        );
    }
    const positive = num > 0;
    return (
        <span
            className={`inline-flex items-center gap-0.5 text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                positive
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "bg-rose-50 text-rose-700 border border-rose-200"
            }`}
        >
            {positive ? <TrendingUp className="size-2.5" /> : <TrendingDown className="size-2.5" />}
            <span>
                {positive ? "+" : ""}
                {num}%
            </span>
        </span>
    );
}

export default function AdminAnalyticsSection() {
    const [range, setRange] = useState("7d");
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchAnalytics = useCallback(async (selectedRange) => {
        setLoading(true);
        setError("");
        try {
            const res = await fetch(`/api/admin/analytics?range=${selectedRange}`, {
                cache: "no-store",
            });
            const json = await res.json().catch(() => ({}));
            if (!res.ok || !json?.ok) {
                throw new Error(json?.error || "Could not load website analytics.");
            }
            setData(json.analytics);
        } catch (err) {
            setError(err?.message || "Could not load website analytics.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchAnalytics(range);
    }, [range, fetchAnalytics]);

    const headline = data?.headline || {};
    const topProducts = (data?.topProducts || []).slice(0, 5);
    const topSearches = (data?.topSearches || []).slice(0, 5);
    const topStores = (data?.topStores || []).slice(0, 5);

    const kpiCards = [
        {
            title: "Visitors Today",
            value: Number(headline.visitorsToday || 0),
            delta: headline.visitorsTodayDeltaPct,
            sub: `Yesterday: ${Number(headline.visitorsYesterday || 0)}`,
            Icon: Users,
        },
        {
            title: "Weekly Visitors (7d)",
            value: Number(headline.visitorsWeek || 0),
            delta: headline.visitorsWeekDeltaPct,
            sub: `Prev 7d: ${Number(headline.visitorsPrevWeek || 0)}`,
            Icon: Activity,
        },
        {
            title: "Monthly Visitors (30d)",
            value: Number(headline.visitorsMonth || 0),
            delta: headline.visitorsMonthDeltaPct,
            sub: `Prev 30d: ${Number(headline.visitorsPrevMonth || 0)}`,
            Icon: BarChart3,
        },
        {
            title: "Page Views",
            value: Number(headline.rangePageViews || 0),
            delta: headline.rangePageViewsDeltaPct,
            sub: `${Number(headline.rangeNewVisitors || 0)} new · ${Number(headline.rangeReturningVisitors || 0)} returning`,
            Icon: Eye,
        },
    ];

    return (
        <section
            aria-label="Website Analytics"
            className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4"
        >
            {/* Section Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-950">
                            Website Analytics
                        </h2>
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <span className="size-1.5 rounded-full bg-emerald-600 animate-pulse" />
                            <span>{Number(headline.activeNow || 0)} active now</span>
                        </span>
                    </div>
                    <p className="text-xs text-slate-500">
                        Daily, weekly &amp; monthly visitors, top viewed listings, and top sellers.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 border border-slate-200/80">
                        {RANGE_OPTIONS.map((opt) => (
                            <button
                                key={opt.value}
                                type="button"
                                onClick={() => setRange(opt.value)}
                                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                                    range === opt.value
                                        ? "bg-white text-slate-950 shadow-xs"
                                        : "text-slate-600 hover:text-slate-900"
                                }`}
                            >
                                {opt.label}
                            </button>
                        ))}
                    </div>

                    <button
                        type="button"
                        onClick={() => fetchAnalytics(range)}
                        disabled={loading}
                        aria-label="Refresh analytics"
                        className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 disabled:opacity-50"
                    >
                        <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
                    </button>

                    <Link
                        href="/admin/analytics"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition-colors"
                    >
                        <span>Full Report</span>
                        <ArrowRight className="size-3.5" />
                    </Link>
                </div>
            </div>

            {error ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 flex items-center justify-between gap-3">
                    <p className="text-xs sm:text-sm text-rose-700 font-medium">{error}</p>
                    <button
                        type="button"
                        onClick={() => fetchAnalytics(range)}
                        className="px-3 py-1.5 rounded-lg bg-white border border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-100 shrink-0"
                    >
                        Retry
                    </button>
                </div>
            ) : loading && !data ? (
                <div className="space-y-4 animate-pulse">
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                        {[0, 1, 2, 3].map((idx) => (
                            <div
                                key={idx}
                                className="h-24 rounded-xl bg-slate-100 border border-slate-200/70"
                            />
                        ))}
                    </div>
                    <div className="grid lg:grid-cols-2 gap-4">
                        <div className="h-44 rounded-xl bg-slate-100 border border-slate-200/70" />
                        <div className="h-44 rounded-xl bg-slate-100 border border-slate-200/70" />
                    </div>
                </div>
            ) : (
                <>
                    {/* 4 Headline Visitor KPI Cards */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                        {kpiCards.map((card) => {
                            const IconComp = card.Icon;
                            return (
                                <div
                                    key={card.title}
                                    className="rounded-xl bg-[#FAFAF9] border border-slate-200/80 p-3.5 space-y-2"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <p className="text-[11px] font-medium text-slate-500 truncate">
                                            {card.title}
                                        </p>
                                        <IconComp className="size-4 text-emerald-700 shrink-0" />
                                    </div>
                                    <div className="flex items-baseline justify-between gap-2">
                                        <p className="text-xl sm:text-2xl font-bold text-slate-950">
                                            {card.value.toLocaleString()}
                                        </p>
                                        <DeltaBadge value={card.delta} />
                                    </div>
                                    <p className="text-[11px] text-slate-500 truncate">{card.sub}</p>
                                </div>
                            );
                        })}
                    </div>

                    {/* Top Viewed Listings & Searches + Top Performing Sellers */}
                    <div className="grid lg:grid-cols-2 gap-4">
                        {/* Top Viewed Listings & Searches */}
                        <div className="rounded-xl border border-slate-200/80 bg-[#FAFAF9] p-3.5 sm:p-4 space-y-3">
                            <div className="flex items-center justify-between gap-2">
                                <h3 className="text-xs sm:text-sm font-semibold text-slate-900">
                                    Top Viewed Listings &amp; Searches
                                </h3>
                                <Link
                                    href="/admin/analytics"
                                    className="text-[11px] font-semibold text-emerald-700 hover:underline"
                                >
                                    See all
                                </Link>
                            </div>

                            {topProducts.length === 0 ? (
                                <p className="text-xs text-slate-500 py-3">
                                    Listing view stats will appear here as visitors browse items.
                                </p>
                            ) : (
                                <div className="space-y-1.5">
                                    {topProducts.map((p) => (
                                        <Link
                                            key={p.productId}
                                            href={`/product/${p.productId}`}
                                            className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white border border-slate-200/80 hover:border-emerald-300 transition-colors"
                                        >
                                            <div className="flex items-center gap-2 min-w-0">
                                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-950 text-white shrink-0">
                                                    {p.itemCode}
                                                </span>
                                                <span
                                                    dir="auto"
                                                    className="text-xs font-semibold text-slate-900 truncate"
                                                >
                                                    {p.name}
                                                </span>
                                            </div>
                                            <span className="text-[11px] font-semibold text-slate-600 shrink-0">
                                                {p.views} views · {p.leads} leads
                                            </span>
                                        </Link>
                                    ))}
                                </div>
                            )}

                            <div className="pt-2 border-t border-slate-200/80">
                                <p className="text-[11px] font-semibold text-slate-500 mb-1.5">
                                    Popular Searches
                                </p>
                                {topSearches.length === 0 ? (
                                    <p className="text-xs text-slate-500">
                                        No search queries recorded in this period yet.
                                    </p>
                                ) : (
                                    <div className="flex flex-wrap gap-1.5">
                                        {topSearches.map((s) => (
                                            <span
                                                key={s.query}
                                                dir="auto"
                                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium border ${
                                                    s.zeroResultsCount > 0
                                                        ? "bg-amber-50 text-amber-800 border-amber-200"
                                                        : "bg-white text-slate-700 border-slate-200"
                                                }`}
                                            >
                                                <span>{s.query}</span>
                                                <span className="font-bold opacity-75">
                                                    ({s.count})
                                                </span>
                                            </span>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Top Performing Sellers */}
                        <div className="rounded-xl border border-slate-200/80 bg-[#FAFAF9] p-3.5 sm:p-4 space-y-3">
                            <div className="flex items-center justify-between gap-2">
                                <h3 className="text-xs sm:text-sm font-semibold text-slate-900">
                                    Top Performing Sellers
                                </h3>
                                <Link
                                    href="/admin/stores"
                                    className="text-[11px] font-semibold text-emerald-700 hover:underline"
                                >
                                    All sellers
                                </Link>
                            </div>

                            {topStores.length === 0 ? (
                                <p className="text-xs text-slate-500 py-3">
                                    No store activity recorded yet for this range.
                                </p>
                            ) : (
                                <div className="space-y-1.5">
                                    {topStores.map((st) => (
                                        <Link
                                            key={st.storeId}
                                            href={
                                                st.username
                                                    ? `/shop/${st.username}`
                                                    : "/admin/stores"
                                            }
                                            className="p-2.5 rounded-lg bg-white border border-slate-200/80 hover:border-emerald-300 flex items-center justify-between gap-3 transition-colors"
                                        >
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <Image
                                                    src={st.logo || "/logo-website-256.png"}
                                                    alt={st.name}
                                                    width={32}
                                                    height={32}
                                                    className="size-8 rounded-lg object-contain bg-[#FAFAF9] border border-slate-200 p-0.5 shrink-0"
                                                />
                                                <div className="min-w-0">
                                                    <p
                                                        dir="auto"
                                                        className="text-xs font-semibold text-slate-900 truncate"
                                                    >
                                                        {st.name}
                                                    </p>
                                                    <p className="text-[11px] text-slate-500 truncate">
                                                        {st.storeViews} profile · {st.productViews}{" "}
                                                        item views
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="text-right shrink-0">
                                                <p className="text-xs font-bold text-emerald-700">
                                                    {st.leads} leads
                                                </p>
                                                <p className="text-[11px] text-slate-500">
                                                    {st.submits} orders · +{st.follows} follows
                                                </p>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </>
            )}
        </section>
    );
}
