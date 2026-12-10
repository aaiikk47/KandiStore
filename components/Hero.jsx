"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import CategoriesMarquee from "./CategoriesMarquee";
import AppIcon from "./AppIcon";

const Hero = () => {
    const router = useRouter();
    const [query, setQuery] = useState("");

    const handleQuickSearch = (e) => {
        e.preventDefault();
        if (!query.trim()) {
            router.push("/shop");
            return;
        }
        router.push(`/shop?search=${encodeURIComponent(query.trim())}`);
    };

    return (
        <section className="bg-[#F6F9FF] border-b border-slate-200/70">
            {/* Viewport-fitted clean editorial hero */}
            <div className="max-w-5xl mx-auto px-5 sm:px-8 min-h-[calc(100svh-104px)] flex flex-col justify-between py-8 sm:py-14 lg:py-16">
                {/* Top spacer for balanced vertical optical centering */}
                <div className="hidden sm:block h-4" aria-hidden="true" />

                {/* Main Centerpiece */}
                <div className="flex flex-col items-center text-center max-w-2xl mx-auto my-auto py-6 sm:py-10">
                    <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700">
                        KandiStore · Buy &amp; Sell Kanditheemu
                    </p>

                    <h1 className="mt-4 sm:mt-5 text-[2.15rem] sm:text-5xl lg:text-[3.5rem] font-semibold tracking-tight text-slate-950 leading-[1.08]">
                        Kanditheemu&apos;s market,{" "}
                        <span className="text-slate-400">without the Viber clutter.</span>
                    </h1>

                    <p className="mt-4 sm:mt-5 text-sm sm:text-base lg:text-lg text-slate-500 max-w-lg leading-relaxed">
                        Browse items, posters, and island announcements by name, Dhivehi, or{" "}
                        <span className="text-slate-800 font-medium">KND-101</span> code — 100% free
                        for everyone on the island.
                    </p>

                    {/* Clean Unified Focal Search Bar */}
                    <form
                        onSubmit={handleQuickSearch}
                        className="mt-7 sm:mt-9 w-full max-w-xl"
                    >
                        <div className="flex items-center gap-2 bg-white border border-slate-200/90 rounded-2xl p-1.5 pl-3.5 sm:pl-4 shadow-sm focus-within:border-emerald-600 focus-within:ring-4 focus-within:ring-emerald-600/10 transition-all duration-150">
                            <AppIcon name="search" size={18} color="muted" className="shrink-0" />
                            <input
                                type="search"
                                enterKeyHint="search"
                                dir="auto"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder="Search items, Dhivehi, or KND-101..."
                                className="w-full min-w-0 bg-transparent outline-none text-[16px] sm:text-sm text-slate-900 placeholder-slate-400 py-1.5"
                            />
                            {query && (
                                <button
                                    type="button"
                                    aria-label="Clear search"
                                    onClick={() => setQuery("")}
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 shrink-0"
                                >
                                    <AppIcon name="close" size={15} color="muted" />
                                </button>
                            )}
                            <button
                                type="submit"
                                className="h-10 sm:h-11 px-4 sm:px-6 rounded-xl bg-emerald-700 hover:bg-emerald-800 active:scale-[0.98] text-white text-sm font-semibold transition-all duration-150 shrink-0"
                            >
                                Search
                            </button>
                        </div>
                    </form>

                    {/* Clean Action Pair */}
                    <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                        <Link
                            href="/create-store"
                            className="h-10 inline-flex items-center gap-2 px-5 rounded-xl bg-emerald-700 hover:bg-emerald-800 active:scale-[0.98] text-white text-sm font-semibold transition-transform duration-150"
                        >
                            <AppIcon name="plus" size={15} color="white" />
                            <span>Start Selling Free</span>
                        </Link>
                        <Link
                            href="/shop"
                            className="h-10 inline-flex items-center gap-1.5 px-5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 active:scale-[0.98] text-slate-700 text-sm font-medium transition-colors duration-150"
                        >
                            <span>Browse Listings</span>
                            <AppIcon name="arrow-right" size={14} color="slate" />
                        </Link>
                    </div>
                </div>

                {/* Bottom Zone: Quiet Value Strip + Category Carousel anchored inside viewport */}
                <div className="w-full space-y-5 pt-6 border-t border-slate-100">
                    <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-2.5 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-2">
                            <AppIcon name="bank" size={15} color="emerald" />
                            <span>Cash, BML &amp; MIB Direct</span>
                        </span>
                        <span className="inline-flex items-center gap-2">
                            <AppIcon name="bell" size={15} color="emerald" />
                            <span>Home-Screen Push Alerts</span>
                        </span>
                    </div>

                    <CategoriesMarquee />
                </div>
            </div>
        </section>
    );
};

export default Hero;
