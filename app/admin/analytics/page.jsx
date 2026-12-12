"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import toast from "react-hot-toast";
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import {
    Activity,
    ArrowUpRight,
    BarChart3,
    Bell,
    Clock,
    Copy,
    Download,
    Eye,
    EyeOff,
    Globe,
    Landmark,
    MessageCircle,
    Monitor,
    Phone,
    RefreshCw,
    Search,
    Share2,
    ShoppingBag,
    Smartphone,
    TrendingDown,
    TrendingUp,
    UserPlus,
    Users,
} from "lucide-react";
import { isAnalyticsDeviceIgnored, setAnalyticsDeviceIgnored } from "@/lib/analytics";
import { formatPriceMVR } from "@/lib/kanditheemu";

const RANGE_OPTIONS = [
    { value: "today", label: "Today" },
    { value: "7d", label: "7 Days" },
    { value: "30d", label: "30 Days" },
    { value: "90d", label: "90 Days" },
    { value: "all", label: "All Time" },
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

function ChartTooltip({ active, payload, label }) {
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

export default function AdminAnalyticsPage() {
    const [range, setRange] = useState("30d");
    const [granularity, setGranularity] = useState("daily");
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [deviceIgnored, setDeviceIgnored] = useState(false);

    useEffect(() => {
        setDeviceIgnored(isAnalyticsDeviceIgnored());
    }, []);

    const fetchAnalytics = useCallback(async (selectedRange) => {
        setLoading(true);
        setError("");
        try {
            const res = await fetch(`/api/admin/analytics?range=${selectedRange}`, {
                cache: "no-store",
            });
            const json = await res.json().catch(() => ({}));
            if (!res.ok || !json?.ok) {
                throw new Error(json?.error || "Failed to load analytics.");
            }
            setData(json.analytics);
        } catch (err) {
            setError(err?.message || "Failed to load analytics.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchAnalytics(range);
    }, [range, fetchAnalytics]);

    const handleToggleIgnoreDevice = () => {
        const next = !deviceIgnored;
        setAnalyticsDeviceIgnored(next);
        setDeviceIgnored(next);
        toast.success(
            next
                ? "This device is now excluded from visitor tracking."
                : "Visitor tracking re-enabled on this device."
        );
    };

    const handleExportCsv = () => {
        if (!data) return;
        const rows = [["Date", "Unique Visitors", "New Visitors", "Returning Visitors", "Page Views", "Actions"]];
        for (const d of data.dailySeries || []) {
            rows.push([
                d.date,
                d.visitors,
                d.newVisitors,
                d.returningVisitors,
                d.pageViews,
                d.actions,
            ]);
        }
        const csv = rows.map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
        const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `kandistore-analytics-${range}-${data.todayMvt || "export"}.csv`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success("Analytics CSV downloaded.");
    };

    const headline = data?.headline || {};
    const actions = data?.actions || {};
    const funnel = data?.funnel || {};
    const devices = data?.devices || {};
    const topProducts = data?.topProducts || [];
    const topStores = data?.topStores || [];
    const topSearches = data?.topSearches || [];
    const zeroResultSearches = data?.zeroResultSearches || [];
    const topPages = data?.topPages || [];
    const referrers = data?.referrers || [];
    const peakHours = data?.peakHours || [];

    const chartData =
        granularity === "monthly"
            ? data?.monthlySeries || []
            : granularity === "weekly"
              ? data?.weeklySeries || []
              : data?.dailySeries || [];

    const funnelStages = [
        { label: "Site Visits", value: Number(funnel.visits || 0) },
        { label: "Viewed a Listing", value: Number(funnel.productViewers || 0) },
        { label: "Buyer Intent (Buy / Viber / Call / Bank)", value: Number(funnel.highIntent || 0) },
        { label: "Buy Now Submitted", value: Number(funnel.submitted || 0) },
    ];
    const funnelBase = Math.max(1, funnelStages[0].value);

    const actionBreakdown = [
        { label: "Product Views", value: Number(actions.productViews || 0), Icon: Eye },
        { label: "Buy Clicked", value: Number(actions.buyNowOpens || 0), Icon: ShoppingBag },
        { label: "Orders Sent", value: Number(actions.buyNowSubmits || 0), Icon: ArrowUpRight },
        { label: "Viber Taps", value: Number(actions.viberClicks || 0), Icon: MessageCircle },
        { label: "Call Taps", value: Number(actions.callClicks || 0), Icon: Phone },
        { label: "Bank Copied", value: Number(actions.copyBankAccount || 0), Icon: Landmark },
        { label: "Viber Shares", value: Number(actions.shareViber || 0), Icon: Share2 },
        { label: "Code Copied", value: Number(actions.copyItemCode || 0), Icon: Copy },
        { label: "Searches", value: Number(actions.searches || 0), Icon: Search },
        { label: "Store Views", value: Number(actions.storeViews || 0), Icon: Globe },
        { label: "New Follows", value: Number(actions.storeFollows || 0), Icon: UserPlus },
        { label: "Push Enabled", value: Number(actions.pushEnables || 0), Icon: Bell },
    ];

    const totalDeviceVisitors =
        Number(devices.mobile || 0) + Number(devices.tablet || 0) + Number(devices.desktop || 0);
    const totalAppModeVisitors = Number(devices.pwa || 0) + Number(devices.browser || 0);

    return (
        <div className="max-w-6xl space-y-6 pb-20">
            {/* Header */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-950">
                            Website Analytics
                        </h1>
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <span className="size-1.5 rounded-full bg-emerald-600 animate-pulse" />
                            <span>{Number(headline.activeNow || 0)} active now</span>
                        </span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                        First-party privacy-safe analytics for KandiStore (Maldives Time, UTC+5).
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={handleToggleIgnoreDevice}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                            deviceIgnored
                                ? "bg-amber-50 border-amber-300 text-amber-800"
                                : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                        }`}
                    >
                        {deviceIgnored ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                        <span>{deviceIgnored ? "Ignoring My Device" : "Ignore My Device"}</span>
                    </button>

                    <button
                        type="button"
                        onClick={handleExportCsv}
                        disabled={!data}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 disabled:opacity-50"
                    >
                        <Download className="size-3.5" />
                        <span>Export CSV</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => fetchAnalytics(range)}
                        disabled={loading}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold disabled:opacity-50"
                    >
                        <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
                        <span>Refresh</span>
                    </button>
                </div>
            </div>

            {/* Range Selector Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex flex-wrap items-center p-1 rounded-xl bg-slate-100 border border-slate-200/80 gap-0.5">
                    {RANGE_OPTIONS.map((opt) => (
                        <button
                            key={opt.value}
                            type="button"
                            onClick={() => setRange(opt.value)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                range === opt.value
                                    ? "bg-white text-slate-950 shadow-xs"
                                    : "text-slate-600 hover:text-slate-900"
                            }`}
                        >
                            {opt.label}
                        </button>
                    ))}
                </div>

                {data?.startDate && (
                    <p className="text-xs text-slate-500">
                        Showing <strong className="text-slate-800">{data.startDate}</strong> to{" "}
                        <strong className="text-slate-800">{data.todayMvt}</strong>
                    </p>
                )}
            </div>

            {error ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-5 flex items-center justify-between gap-3">
                    <p className="text-sm text-rose-700 font-medium">{error}</p>
                    <button
                        type="button"
                        onClick={() => fetchAnalytics(range)}
                        className="px-3.5 py-2 rounded-lg bg-white border border-rose-200 text-xs font-semibold text-rose-700"
                    >
                        Retry
                    </button>
                </div>
            ) : loading && !data ? (
                <div className="space-y-4 animate-pulse">
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                        {[0, 1, 2, 3].map((i) => (
                            <div key={i} className="h-28 rounded-xl bg-slate-100 border border-slate-200" />
                        ))}
                    </div>
                    <div className="h-72 rounded-xl bg-slate-100 border border-slate-200" />
                </div>
            ) : (
                <>
                    {/* Row 1: Headline KPIs */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                            <div className="flex items-center justify-between">
                                <p className="text-xs font-medium text-slate-500">Visitors Today (DAU)</p>
                                <Users className="size-4 text-emerald-700" />
                            </div>
                            <div className="flex items-baseline justify-between gap-2">
                                <p className="text-2xl font-bold text-slate-950">
                                    {Number(headline.visitorsToday || 0).toLocaleString()}
                                </p>
                                <DeltaBadge value={headline.visitorsTodayDeltaPct} />
                            </div>
                            <p className="text-[11px] text-slate-500">
                                Yesterday: {Number(headline.visitorsYesterday || 0).toLocaleString()}
                            </p>
                        </div>

                        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                            <div className="flex items-center justify-between">
                                <p className="text-xs font-medium text-slate-500">This Week (7d WAU)</p>
                                <Activity className="size-4 text-emerald-700" />
                            </div>
                            <div className="flex items-baseline justify-between gap-2">
                                <p className="text-2xl font-bold text-slate-950">
                                    {Number(headline.visitorsWeek || 0).toLocaleString()}
                                </p>
                                <DeltaBadge value={headline.visitorsWeekDeltaPct} />
                            </div>
                            <p className="text-[11px] text-slate-500">
                                Prev 7d: {Number(headline.visitorsPrevWeek || 0).toLocaleString()}
                            </p>
                        </div>

                        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                            <div className="flex items-center justify-between">
                                <p className="text-xs font-medium text-slate-500">This Month (30d MAU)</p>
                                <BarChart3 className="size-4 text-emerald-700" />
                            </div>
                            <div className="flex items-baseline justify-between gap-2">
                                <p className="text-2xl font-bold text-slate-950">
                                    {Number(headline.visitorsMonth || 0).toLocaleString()}
                                </p>
                                <DeltaBadge value={headline.visitorsMonthDeltaPct} />
                            </div>
                            <p className="text-[11px] text-slate-500">
                                Prev 30d: {Number(headline.visitorsPrevMonth || 0).toLocaleString()}
                            </p>
                        </div>

                        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                            <div className="flex items-center justify-between">
                                <p className="text-xs font-medium text-slate-500">Page Views ({range.toUpperCase()})</p>
                                <Eye className="size-4 text-emerald-700" />
                            </div>
                            <div className="flex items-baseline justify-between gap-2">
                                <p className="text-2xl font-bold text-slate-950">
                                    {Number(headline.rangePageViews || 0).toLocaleString()}
                                </p>
                                <DeltaBadge value={headline.rangePageViewsDeltaPct} />
                            </div>
                            <p className="text-[11px] text-slate-500">
                                {Number(headline.rangeSessions || 0)} sessions ·{" "}
                                {Number(headline.avgPagesPerSession || 0)} pgs/session
                            </p>
                        </div>
                    </div>

                    {/* Row 2: Main Trend Chart */}
                    <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                                <h2 className="text-sm sm:text-base font-semibold text-slate-950">
                                    Visitors, Page Views &amp; Actions
                                </h2>
                                <p className="text-xs text-slate-500">
                                    {Number(headline.rangeVisitors || 0).toLocaleString()} unique visitors in range (
                                    {Number(headline.rangeNewVisitors || 0)} new ·{" "}
                                    {Number(headline.rangeReturningVisitors || 0)} returning)
                                </p>
                            </div>
                            <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 border border-slate-200 self-start">
                                {GRANULARITY_OPTIONS.map((opt) => (
                                    <button
                                        key={opt.value}
                                        type="button"
                                        onClick={() => setGranularity(opt.value)}
                                        className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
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

                        <div className="w-full h-[260px] sm:h-[300px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart
                                    data={chartData}
                                    margin={{ top: 10, right: 10, left: -15, bottom: 0 }}
                                >
                                    <defs>
                                        <linearGradient id="fullVisitorsFill" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#385CAB" stopOpacity={0.34} />
                                            <stop offset="95%" stopColor="#385CAB" stopOpacity={0.02} />
                                        </linearGradient>
                                        <linearGradient id="fullActionsFill" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.28} />
                                            <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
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
                                    <Tooltip content={<ChartTooltip />} />
                                    <Area
                                        type="monotone"
                                        dataKey="pageViews"
                                        name="Page Views"
                                        stroke="#94a3b8"
                                        fill="none"
                                        strokeWidth={1.75}
                                        strokeDasharray="4 4"
                                    />
                                    <Area
                                        type="monotone"
                                        dataKey="visitors"
                                        name="Unique Visitors"
                                        stroke="#385CAB"
                                        fill="url(#fullVisitorsFill)"
                                        strokeWidth={2.25}
                                    />
                                    <Area
                                        type="monotone"
                                        dataKey="actions"
                                        name="Buyer Actions"
                                        stroke="#10b981"
                                        fill="url(#fullActionsFill)"
                                        strokeWidth={2}
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* Row 3: Conversion Funnel + All Action Totals */}
                    <div className="grid lg:grid-cols-12 gap-4 sm:gap-6">
                        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
                            <div>
                                <h2 className="text-sm sm:text-base font-semibold text-slate-950">
                                    Buyer Conversion Funnel
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Unique visitors moving from browsing to contacting or ordering
                                </p>
                            </div>
                            <div className="space-y-3">
                                {funnelStages.map((stage, idx) => {
                                    const pct = Math.round((stage.value / funnelBase) * 100);
                                    return (
                                        <div key={stage.label} className="space-y-1">
                                            <div className="flex items-center justify-between text-xs">
                                                <span className="font-medium text-slate-700">
                                                    {idx + 1}. {stage.label}
                                                </span>
                                                <span className="font-bold text-slate-950">
                                                    {stage.value.toLocaleString()}{" "}
                                                    <span className="font-normal text-slate-500">
                                                        ({pct}%)
                                                    </span>
                                                </span>
                                            </div>
                                            <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                                                <div
                                                    className="h-full rounded-full bg-emerald-700 transition-all duration-300"
                                                    style={{ width: `${Math.max(pct, stage.value > 0 ? 4 : 0)}%` }}
                                                />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h2 className="text-sm sm:text-base font-semibold text-slate-950">
                                        Tracked Actions Breakdown
                                    </h2>
                                    <p className="text-xs text-slate-500">
                                        Every key marketplace interaction in this period
                                    </p>
                                </div>
                                <span className="text-xs font-semibold text-emerald-700">
                                    PWA Installs: {Number(actions.pwaInstalls || 0)}
                                </span>
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
                                {actionBreakdown.map((item) => {
                                    const IconComp = item.Icon;
                                    return (
                                        <div
                                            key={item.label}
                                            className="p-3 rounded-xl bg-[#FAFAF9] border border-slate-200/80"
                                        >
                                            <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                                                <IconComp className="size-3.5 text-emerald-700 shrink-0" />
                                                <span className="truncate">{item.label}</span>
                                            </div>
                                            <p className="text-lg font-bold text-slate-950 mt-1">
                                                {item.value.toLocaleString()}
                                            </p>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    {/* Row 4: Top Listings & Top Stores */}
                    <div className="grid lg:grid-cols-2 gap-4 sm:gap-6">
                        {/* Top Listings */}
                        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
                            <h2 className="text-sm sm:text-base font-semibold text-slate-950">
                                Top Viewed Listings
                            </h2>
                            {topProducts.length === 0 ? (
                                <p className="text-xs sm:text-sm text-slate-500 py-6 text-center">
                                    No listing views recorded yet for this range.
                                </p>
                            ) : (
                                <div className="space-y-2">
                                    {topProducts.map((item) => (
                                        <Link
                                            key={item.productId}
                                            href={`/product/${item.productId}`}
                                            className="p-2.5 rounded-xl bg-[#FAFAF9] border border-slate-200/80 hover:border-emerald-300 flex items-center justify-between gap-3 transition-colors"
                                        >
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-1.5">
                                                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-950 text-white shrink-0">
                                                        {item.itemCode}
                                                    </span>
                                                    {item.storeName && (
                                                        <span className="text-[11px] text-slate-500 truncate">
                                                            {item.storeName}
                                                        </span>
                                                    )}
                                                </div>
                                                <p
                                                    dir="auto"
                                                    className="text-xs sm:text-sm font-semibold text-slate-900 truncate mt-0.5"
                                                >
                                                    {item.name}
                                                </p>
                                            </div>
                                            <div className="text-right shrink-0">
                                                <p className="text-xs font-bold text-slate-950">
                                                    {item.views} views
                                                </p>
                                                <p className="text-[11px] text-emerald-700 font-medium">
                                                    {item.leads} leads · {item.submits} orders
                                                </p>
                                                {item.price != null && item.listingType !== "ANNOUNCEMENT" && (
                                                    <p className="text-[10px] text-slate-400">
                                                        {formatPriceMVR(item.price)}
                                                    </p>
                                                )}
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Top Stores */}
                        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
                            <h2 className="text-sm sm:text-base font-semibold text-slate-950">
                                Top Performing Sellers
                            </h2>
                            {topStores.length === 0 ? (
                                <p className="text-xs sm:text-sm text-slate-500 py-6 text-center">
                                    No store activity recorded yet for this range.
                                </p>
                            ) : (
                                <div className="space-y-2">
                                    {topStores.map((st) => (
                                        <Link
                                            key={st.storeId}
                                            href={st.username ? `/shop/${st.username}` : "/admin/stores"}
                                            className="p-2.5 rounded-xl bg-[#FAFAF9] border border-slate-200/80 hover:border-emerald-300 flex items-center justify-between gap-3 transition-colors"
                                        >
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <Image
                                                    src={st.logo || "/logo-website-256.png"}
                                                    alt={st.name}
                                                    width={34}
                                                    height={34}
                                                    className="size-8 rounded-lg object-contain bg-white border border-slate-200 p-0.5 shrink-0"
                                                />
                                                <div className="min-w-0">
                                                    <p
                                                        dir="auto"
                                                        className="text-xs sm:text-sm font-semibold text-slate-900 truncate"
                                                    >
                                                        {st.name}
                                                    </p>
                                                    <p className="text-[11px] text-slate-500 truncate">
                                                        {st.storeViews} profile · {st.productViews} item views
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

                    {/* Row 5: Search Intelligence (Popular + Zero-Result Unmet Demand) */}
                    <div className="grid lg:grid-cols-2 gap-4 sm:gap-6">
                        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
                            <h2 className="text-sm sm:text-base font-semibold text-slate-950">
                                Top Search Queries
                            </h2>
                            {topSearches.length === 0 ? (
                                <p className="text-xs sm:text-sm text-slate-500 py-4">
                                    No searches logged in this period yet.
                                </p>
                            ) : (
                                <div className="space-y-1.5">
                                    {topSearches.map((s) => (
                                        <div
                                            key={s.query}
                                            className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#FAFAF9] border border-slate-200/80 text-xs"
                                        >
                                            <span dir="auto" className="font-semibold text-slate-900">
                                                &ldquo;{s.query}&rdquo;
                                            </span>
                                            <span className="text-slate-600 shrink-0">
                                                <strong>{s.count}</strong> searches · avg {s.avgResults} results
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
                            <div>
                                <h2 className="text-sm sm:text-base font-semibold text-slate-950">
                                    Unmet Demand (Zero-Result Searches)
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Things residents searched for that nobody is selling yet
                                </p>
                            </div>
                            {zeroResultSearches.length === 0 ? (
                                <p className="text-xs sm:text-sm text-slate-500 py-4">
                                    Great news — no zero-result searches in this period.
                                </p>
                            ) : (
                                <div className="flex flex-wrap gap-2">
                                    {zeroResultSearches.map((s) => (
                                        <span
                                            key={s.query}
                                            dir="auto"
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-900"
                                        >
                                            <span>{s.query}</span>
                                            <span className="text-[11px] opacity-75">×{s.count}</span>
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Row 6: Peak Hours + Traffic Sources + Devices/PWA + Top Pages */}
                    <div className="grid lg:grid-cols-12 gap-4 sm:gap-6">
                        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
                            <div className="flex items-center gap-2">
                                <Clock className="size-4 text-emerald-700" />
                                <div>
                                    <h2 className="text-sm sm:text-base font-semibold text-slate-950">
                                        Peak Activity Hours (Maldives Time)
                                    </h2>
                                    <p className="text-xs text-slate-500">
                                        Best times of day for sellers to post new listings
                                    </p>
                                </div>
                            </div>
                            <div className="w-full h-[210px]">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart
                                        data={peakHours}
                                        margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                                    >
                                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.5} />
                                        <XAxis
                                            dataKey="label"
                                            interval={2}
                                            tick={{ fontSize: 10, fill: "#64748b" }}
                                            tickLine={false}
                                            axisLine={false}
                                        />
                                        <YAxis
                                            allowDecimals={false}
                                            tick={{ fontSize: 10, fill: "#64748b" }}
                                            tickLine={false}
                                            axisLine={false}
                                        />
                                        <Tooltip content={<ChartTooltip />} />
                                        <Bar
                                            dataKey="views"
                                            name="Page Views"
                                            fill="#385CAB"
                                            radius={[4, 4, 0, 0]}
                                        />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
                            <h2 className="text-sm sm:text-base font-semibold text-slate-950">
                                Traffic Sources
                            </h2>
                            {referrers.length === 0 ? (
                                <p className="text-xs text-slate-500">No referrer data yet.</p>
                            ) : (
                                <div className="space-y-2">
                                    {referrers.map((r) => (
                                        <div
                                            key={r.source}
                                            className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-[#FAFAF9] border border-slate-200/80"
                                        >
                                            <span className="font-semibold text-slate-800 truncate">
                                                {r.source}
                                            </span>
                                            <span className="text-slate-600 shrink-0">
                                                <strong>{r.visitors}</strong> visitors · {r.views} views
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Row 7: Device / PWA Breakdown & Top Pages */}
                    <div className="grid lg:grid-cols-2 gap-4 sm:gap-6">
                        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
                            <h2 className="text-sm sm:text-base font-semibold text-slate-950">
                                Devices, App Mode &amp; OS
                            </h2>
                            <div className="grid grid-cols-3 gap-2.5 text-center">
                                <div className="p-3 rounded-xl bg-[#FAFAF9] border border-slate-200/80">
                                    <Smartphone className="size-4 text-emerald-700 mx-auto mb-1" />
                                    <p className="text-lg font-bold text-slate-950">
                                        {Number(devices.mobile || 0)}
                                    </p>
                                    <p className="text-[11px] text-slate-500">
                                        Mobile (
                                        {totalDeviceVisitors
                                            ? Math.round((Number(devices.mobile || 0) / totalDeviceVisitors) * 100)
                                            : 0}
                                        %)
                                    </p>
                                </div>
                                <div className="p-3 rounded-xl bg-[#FAFAF9] border border-slate-200/80">
                                    <Monitor className="size-4 text-emerald-700 mx-auto mb-1" />
                                    <p className="text-lg font-bold text-slate-950">
                                        {Number(devices.desktop || 0)}
                                    </p>
                                    <p className="text-[11px] text-slate-500">
                                        Desktop (
                                        {totalDeviceVisitors
                                            ? Math.round((Number(devices.desktop || 0) / totalDeviceVisitors) * 100)
                                            : 0}
                                        %)
                                    </p>
                                </div>
                                <div className="p-3 rounded-xl bg-[#FAFAF9] border border-slate-200/80">
                                    <Globe className="size-4 text-emerald-700 mx-auto mb-1" />
                                    <p className="text-lg font-bold text-slate-950">
                                        {Number(devices.pwa || 0)}
                                    </p>
                                    <p className="text-[11px] text-slate-500">
                                        PWA App (
                                        {totalAppModeVisitors
                                            ? Math.round((Number(devices.pwa || 0) / totalAppModeVisitors) * 100)
                                            : 0}
                                        %)
                                    </p>
                                </div>
                            </div>

                            {Array.isArray(devices.osBreakdown) && devices.osBreakdown.length > 0 && (
                                <div className="flex flex-wrap gap-2 pt-1">
                                    {devices.osBreakdown.map((item) => (
                                        <span
                                            key={item.os}
                                            className="px-2.5 py-1 rounded-md bg-slate-100 text-xs font-medium text-slate-700"
                                        >
                                            {item.os}: <strong>{item.visitors}</strong>
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
                            <h2 className="text-sm sm:text-base font-semibold text-slate-950">
                                Most Visited Pages
                            </h2>
                            {topPages.length === 0 ? (
                                <p className="text-xs text-slate-500">No page views recorded yet.</p>
                            ) : (
                                <div className="space-y-1.5">
                                    {topPages.map((pg) => (
                                        <div
                                            key={pg.path}
                                            className="flex items-center justify-between gap-2 text-xs px-3 py-2 rounded-lg bg-[#FAFAF9] border border-slate-200/80"
                                        >
                                            <span className="font-mono text-slate-800 truncate">
                                                {pg.path}
                                            </span>
                                            <span className="text-slate-600 shrink-0">
                                                <strong>{pg.views}</strong> views · {pg.visitors} visitors
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
