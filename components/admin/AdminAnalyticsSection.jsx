"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
    Area,
    AreaChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import {
    Activity,
    ArrowRight,
    ArrowUpRight,
    BarChart3,
    Eye,
    MessageCircle,
    Phone,
    RefreshCw,
    Search,
    ShoppingBag,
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

const GRANULARITY_OPTIONS = [
    { value: "daily", label: "Daily" },
    { value: "weekly", label: "Weekly" },
    { value: "monthly", label: "Monthly" },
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

function CustomTooltip({ active, payload, label }) {
    if (!active || !payload?.length) return null;
    return (
        <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 shadow-md text-xs space-y-1">
            <p className="font-semibold text-slate-900">{label}</p>
            {payload.map((entry) => (
                <div key={entry.dataKey} className="flex items-center justify-between gap-4">
                    <span className="flex items-center gap-1.5 text-slate-600">
                        <span
                            className="size-2 rounded-full inline-block"
                            style={{ backgroundColor: entry.color }}
                        />
                        {entry.name}
                    </span>
                    <span className="font-bold text-slate-950">{entry.value}</span>
                </div>
            ))}
        </div>
    );
}

export default function AdminAnalyticsSection() {
    const [range, setRange] = useState("7d");
    const [granularity, setGranularity] = useState("daily");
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
    const actions = data?.actions || {};
    const topProducts = (data?.topProducts || []).slice(0, 3);
    const topSearches = (data?.topSearches || []).slice(0, 5);

    const chartData =
        granularity === "monthly"
            ? data?.monthlySeries || []
            : granularity === "weekly"
              ? data?.weeklySeries || []
              : data?.dailySeries || [];

    const totalIntentLeads =
        Number(actions.buyNowOpens || 0) +
        Number(actions.viberClicks || 0) +
        Number(actions.callClicks || 0) +
        Number(actions.copyBankAccount || 0);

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

    const actionItems = [
        { label: "Listing Views", value: Number(actions.productViews || 0), Icon: Eye },
        { label: "Buy Clicked", value: Number(actions.buyNowOpens || 0), Icon: ShoppingBag },
        { label: "Orders Sent", value: Number(actions.buyNowSubmits || 0), Icon: ArrowUpRight },
        { label: "Viber Taps", value: Number(actions.viberClicks || 0), Icon: MessageCircle },
        { label: "Call Taps", value: Number(actions.callClicks || 0), Icon: Phone },
        { label: "Searches", value: Number(actions.searches || 0), Icon: Search },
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
                        Daily, weekly &amp; monthly visitors and buyer actions (Maldives Time, UTC+5).
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {/* Timeframe Switcher */}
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
                    <div className="h-56 rounded-xl bg-slate-100 border border-slate-200/70" />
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

                    {/* Visitors & Page Views Chart */}
                    <div className="rounded-xl border border-slate-200/80 bg-[#FAFAF9] p-3.5 sm:p-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                            <div>
                                <p className="text-xs sm:text-sm font-semibold text-slate-900">
                                    Visitors &amp; Page Views Trend
                                </p>
                                <p className="text-[11px] text-slate-500">
                                    Switch between daily, weekly, and monthly totals
                                </p>
                            </div>
                            <div className="inline-flex items-center p-0.5 rounded-lg bg-white border border-slate-200 self-start">
                                {GRANULARITY_OPTIONS.map((opt) => (
                                    <button
                                        key={opt.value}
                                        type="button"
                                        onClick={() => setGranularity(opt.value)}
                                        className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                                            granularity === opt.value
                                                ? "bg-emerald-700 text-white"
                                                : "text-slate-600 hover:text-slate-900"
                                        }`}
                                    >
                                        {opt.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="w-full h-[210px] sm:h-[240px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart
                                    data={chartData}
                                    margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
                                >
                                    <defs>
                                        <linearGradient id="ksVisitorsFill" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#385CAB" stopOpacity={0.32} />
                                            <stop offset="95%" stopColor="#385CAB" stopOpacity={0.02} />
                                        </linearGradient>
                                        <linearGradient id="ksViewsFill" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#0a62b5" stopOpacity={0.14} />
                                            <stop offset="95%" stopColor="#0a62b5" stopOpacity={0.0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.5} />
                                    <XAxis
                                        dataKey="label"
                                        tick={{ fontSize: 11, fill: "#64748b" }}
                                        tickLine={false}
                                        axisLine={false}
                                    />
                                    <YAxis
                                        allowDecimals={false}
                                        tick={{ fontSize: 11, fill: "#64748b" }}
                                        tickLine={false}
                                        axisLine={false}
                                    />
                                    <Tooltip content={<CustomTooltip />} />
                                    <Area
                                        type="monotone"
                                        dataKey="pageViews"
                                        name="Page Views"
                                        stroke="#94a3b8"
                                        fill="url(#ksViewsFill)"
                                        strokeWidth={1.75}
                                        strokeDasharray="4 4"
                                    />
                                    <Area
                                        type="monotone"
                                        dataKey="visitors"
                                        name="Unique Visitors"
                                        stroke="#385CAB"
                                        fill="url(#ksVisitorsFill)"
                                        strokeWidth={2.25}
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* Two-Column Action Summary + Top Listings / Searches */}
                    <div className="grid lg:grid-cols-2 gap-4">
                        {/* Key Buyer Actions */}
                        <div className="rounded-xl border border-slate-200/80 bg-[#FAFAF9] p-3.5 sm:p-4 space-y-3">
                            <div className="flex items-center justify-between gap-2">
                                <h3 className="text-xs sm:text-sm font-semibold text-slate-900">
                                    Key Buyer Actions
                                </h3>
                                <span className="text-[11px] font-semibold text-emerald-700">
                                    {totalIntentLeads} total buyer leads
                                </span>
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                {actionItems.map((item) => {
                                    const IconComp = item.Icon;
                                    return (
                                        <div
                                            key={item.label}
                                            className="rounded-lg bg-white border border-slate-200/80 px-3 py-2.5"
                                        >
                                            <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                                                <IconComp className="size-3.5 text-emerald-700 shrink-0" />
                                                <span className="truncate">{item.label}</span>
                                            </div>
                                            <p className="text-base sm:text-lg font-bold text-slate-950 mt-1">
                                                {item.value.toLocaleString()}
                                            </p>
                                        </div>
                                    );
                                })}
                            </div>

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 pt-1">
                                <span>
                                    Bank Copied:{" "}
                                    <strong className="text-slate-800">
                                        {Number(actions.copyBankAccount || 0)}
                                    </strong>
                                </span>
                                <span>
                                    Viber Shares:{" "}
                                    <strong className="text-slate-800">
                                        {Number(actions.shareViber || 0)}
                                    </strong>
                                </span>
                                <span>
                                    Follows:{" "}
                                    <strong className="text-slate-800">
                                        {Number(actions.storeFollows || 0)}
                                    </strong>
                                </span>
                                <span>
                                    Push Alerts:{" "}
                                    <strong className="text-slate-800">
                                        {Number(actions.pushEnables || 0)}
                                    </strong>
                                </span>
                            </div>
                        </div>

                        {/* Top Listings & Top Searches */}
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
                    </div>
                </>
            )}
        </section>
    );
}
