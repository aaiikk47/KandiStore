"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BarChart3, Eye, MessageCircle, ShoppingBag, Users } from "lucide-react";

export default function StoreInsightsCard({ storeId }) {
    const [days, setDays] = useState(7);
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!storeId) return;
        let cancelled = false;
        setLoading(true);
        fetch(`/api/store/analytics?days=${days}`, { cache: "no-store" })
            .then((res) => res.json())
            .then((json) => {
                if (!cancelled && json?.ok) {
                    setData(json.insights);
                }
            })
            .catch(() => {})
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [storeId, days]);

    const summary = data?.summary || {};
    const topProducts = data?.topProducts || [];

    const metrics = [
        {
            label: "Listing Views",
            value: Number(summary.productViews || 0),
            Icon: Eye,
        },
        {
            label: "Unique Viewers",
            value: Number(summary.uniqueViewers || 0),
            Icon: Users,
        },
        {
            label: "Viber & Call Taps",
            value: Number(summary.viberClicks || 0) + Number(summary.callClicks || 0),
            Icon: MessageCircle,
        },
        {
            label: "Buy Clicks",
            value: Number(summary.buyNowOpens || 0),
            Icon: ShoppingBag,
        },
    ];

    return (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-2">
                    <div className="size-8 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shrink-0">
                        <BarChart3 className="size-4" />
                    </div>
                    <div>
                        <h2 className="font-semibold text-slate-950 text-sm sm:text-base">
                            Your Store Insights
                        </h2>
                        <p className="text-xs text-slate-500">
                            How buyers are viewing and contacting your listings
                        </p>
                    </div>
                </div>

                <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 border border-slate-200 self-start">
                    {[
                        { value: 7, label: "Last 7 Days" },
                        { value: 30, label: "Last 30 Days" },
                    ].map((opt) => (
                        <button
                            key={opt.value}
                            type="button"
                            onClick={() => setDays(opt.value)}
                            className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                                days === opt.value
                                    ? "bg-white text-slate-950 shadow-xs"
                                    : "text-slate-600 hover:text-slate-900"
                            }`}
                        >
                            {opt.label}
                        </button>
                    ))}
                </div>
            </div>

            {loading && !data ? (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 animate-pulse">
                    {[0, 1, 2, 3].map((i) => (
                        <div key={i} className="h-20 rounded-xl bg-slate-100" />
                    ))}
                </div>
            ) : (
                <>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                        {metrics.map((m) => {
                            const IconComp = m.Icon;
                            return (
                                <div
                                    key={m.label}
                                    className="rounded-xl bg-[#FAFAF9] border border-slate-200/80 p-3.5"
                                >
                                    <div className="flex items-center justify-between gap-1 text-[11px] text-slate-500">
                                        <span className="truncate">{m.label}</span>
                                        <IconComp className="size-3.5 text-emerald-700 shrink-0" />
                                    </div>
                                    <p className="text-xl font-bold text-slate-950 mt-1">
                                        {m.value.toLocaleString()}
                                    </p>
                                </div>
                            );
                        })}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                        <span>
                            Store Profile Views:{" "}
                            <strong className="text-slate-800">{Number(summary.storeViews || 0)}</strong>
                        </span>
                        <span>
                            Viber Shares:{" "}
                            <strong className="text-slate-800">{Number(summary.shares || 0)}</strong>
                        </span>
                        <span>
                            Bank Copied:{" "}
                            <strong className="text-slate-800">{Number(summary.bankCopies || 0)}</strong>
                        </span>
                        <span>
                            New Follows:{" "}
                            <strong className="text-slate-800">{Number(summary.newFollows || 0)}</strong>
                        </span>
                    </div>

                    {topProducts.length > 0 && (
                        <div className="pt-3 border-t border-slate-200/80 space-y-2">
                            <p className="text-xs font-semibold text-slate-700">
                                Most Viewed Listings ({days}d)
                            </p>
                            <div className="space-y-1.5">
                                {topProducts.map((item) => (
                                    <Link
                                        key={item.productId}
                                        href={`/product/${item.productId}`}
                                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#FAFAF9] border border-slate-200/80 hover:border-emerald-300 transition-colors"
                                    >
                                        <div className="flex items-center gap-2 min-w-0">
                                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-950 text-white shrink-0">
                                                {item.itemCode}
                                            </span>
                                            <span
                                                dir="auto"
                                                className="text-xs font-semibold text-slate-900 truncate"
                                            >
                                                {item.name}
                                            </span>
                                        </div>
                                        <span className="text-[11px] font-semibold text-slate-600 shrink-0">
                                            {item.views} views · {item.leads} taps
                                        </span>
                                    </Link>
                                ))}
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
