"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import ProductCard from "@/components/ProductCard";
import AppIcon from "@/components/AppIcon";
import CustomSelect from "@/components/CustomSelect";
import { useRouter, useSearchParams } from "next/navigation";
import { useSelector } from "react-redux";
import { ISLAND_CATEGORIES, BUSINESS_TYPES } from "@/lib/kanditheemu";
import { trackEvent } from "@/lib/analytics";

function ShopContent() {
    const searchParams = useSearchParams();
    const activeSearch = searchParams.get("search") || "";
    const initialType = searchParams.get("type") || "ALL";
    const initialCategory = searchParams.get("category") || "ALL";
    const router = useRouter();

    const [listingType, setListingType] = useState(initialType);
    const [selectedCategory, setSelectedCategory] = useState(initialCategory);
    const [selectedBusinessType, setSelectedBusinessType] = useState("ALL");

    const products = useSelector((state) => state.product.list);
    const stores = useSelector((state) => state.marketplace.stores);

    const storeMap = new Map(stores.map((s) => [s.id, s]));

    const filteredProducts = products.filter((product) => {
        if (product.isHidden) return false;
        const store = storeMap.get(product.storeId) || product.store;
        if (store?.isBanned) return false;

        if (listingType !== "ALL" && product.listingType !== listingType) {
            return false;
        }
        if (selectedCategory !== "ALL" && product.category !== selectedCategory) {
            return false;
        }
        if (selectedBusinessType !== "ALL" && store?.businessType !== selectedBusinessType) {
            return false;
        }
        if (activeSearch.trim()) {
            const q = activeSearch.trim().toLowerCase();
            const matchName = product.name?.toLowerCase().includes(q);
            const matchCode = product.itemCode?.toLowerCase().includes(q);
            const matchDesc = product.description?.toLowerCase().includes(q);
            const matchStore = store?.name?.toLowerCase().includes(q);
            return matchName || matchCode || matchDesc || matchStore;
        }
        return true;
    });

    const lastTrackedSearchRef = useRef("");
    useEffect(() => {
        const q = activeSearch.trim();
        if (!q || products.length === 0) return;
        const key = `${q.toLowerCase()}|${filteredProducts.length}`;
        if (lastTrackedSearchRef.current === key) return;
        lastTrackedSearchRef.current = key;

        trackEvent("search", {
            path: "/shop",
            dedupeSuffix: q.toLowerCase(),
            meta: {
                query: q,
                resultsCount: filteredProducts.length,
                zeroResults: filteredProducts.length === 0,
            },
        });
    }, [activeSearch, filteredProducts.length, products.length]);

    const resetFilters = () => {
        setListingType("ALL");
        setSelectedCategory("ALL");
        setSelectedBusinessType("ALL");
        router.replace("/shop");
    };

    const businessFilterOptions = [
        { value: "ALL", label: "All Seller Types" },
        ...BUSINESS_TYPES.map((bt) => ({ value: bt.value, label: bt.label })),
    ];

    return (
        <div className="min-h-[70vh] mx-4 sm:mx-6 my-8">
            <div className="max-w-7xl mx-auto">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
                            Browse KandiStore
                        </h1>
                        <p className="text-sm text-slate-500 mt-1">
                            Use the top search bar to search by item name, Dhivehi text, or Item Code (KND-101)
                        </p>
                    </div>

                    {activeSearch && (
                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-900 self-start">
                            <span>
                                Results for: <strong dir="auto">&ldquo;{activeSearch}&rdquo;</strong>
                            </span>
                            <button
                                type="button"
                                onClick={() => router.replace("/shop")}
                                aria-label="Clear search"
                                className="p-0.5 rounded hover:bg-emerald-100"
                            >
                                <AppIcon name="close" size={12} color="emeraldDark" />
                            </button>
                        </div>
                    )}
                </div>

                {/* Type + Business Filter Row */}
                <div className="flex flex-wrap items-center gap-2 mb-4">
                    {[
                        { value: "ALL", label: "All Posts", icon: null },
                        { value: "ITEM", label: "Items for Sale", icon: "tag" },
                        { value: "ANNOUNCEMENT", label: "Announcements", icon: "megaphone" },
                    ].map((tab) => {
                        const active = listingType === tab.value;
                        return (
                            <button
                                key={tab.value}
                                type="button"
                                onClick={() => {
                                    setListingType(tab.value);
                                    if (tab.value !== "ALL") {
                                        trackEvent("filter_apply", {
                                            meta: { filterType: "listing_type", value: tab.value },
                                        });
                                    }
                                }}
                                className={`h-8 inline-flex items-center gap-1.5 px-3 rounded-lg text-xs font-semibold transition-colors duration-150 ${
                                    active
                                        ? "bg-slate-950 text-white"
                                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                                }`}
                            >
                                {tab.icon && (
                                    <AppIcon
                                        name={tab.icon}
                                        size={14}
                                        color={active ? "white" : "slate"}
                                    />
                                )}
                                <span>{tab.label}</span>
                            </button>
                        );
                    })}

                    <span className="hidden sm:inline-block text-slate-300 mx-1">|</span>

                    <CustomSelect
                        size="sm"
                        ariaLabel="Filter by seller type"
                        value={selectedBusinessType}
                        onChange={(e) => {
                            const val = e.target.value;
                            setSelectedBusinessType(val);
                            if (val !== "ALL") {
                                trackEvent("filter_apply", {
                                    meta: { filterType: "business_type", value: val },
                                });
                            }
                        }}
                        options={businessFilterOptions}
                        className="w-44 sm:w-48"
                    />

                    {(activeSearch ||
                        listingType !== "ALL" ||
                        selectedCategory !== "ALL" ||
                        selectedBusinessType !== "ALL") && (
                        <button
                            type="button"
                            onClick={resetFilters}
                            className="text-xs font-medium text-rose-600 hover:underline ml-1"
                        >
                            Reset filters
                        </button>
                    )}
                </div>

                {/* Category Pills */}
                <div className="relative mb-6">
                    <div className="flex items-center gap-2 overflow-x-auto sm:flex-wrap no-scrollbar pb-1 pr-6 sm:pr-0">
                        <button
                            type="button"
                            onClick={() => setSelectedCategory("ALL")}
                            className={`h-8 px-3 rounded-lg text-xs font-semibold shrink-0 transition-colors duration-150 ${
                                selectedCategory === "ALL"
                                    ? "bg-emerald-700 text-white"
                                    : "bg-emerald-50 text-emerald-900 hover:bg-emerald-100"
                            }`}
                        >
                            All Categories
                        </button>
                        {ISLAND_CATEGORIES.map((cat) => (
                            <button
                                key={cat}
                                type="button"
                                onClick={() => {
                                    setSelectedCategory(cat);
                                    trackEvent("filter_apply", {
                                        category: cat,
                                        meta: { filterType: "category", value: cat },
                                    });
                                }}
                                className={`h-8 px-3 rounded-lg text-xs font-medium shrink-0 transition-colors duration-150 ${
                                    selectedCategory === cat
                                        ? "bg-emerald-700 text-white"
                                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                                }`}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>
                    <div className="pointer-events-none sm:hidden absolute right-0 top-0 bottom-1 w-8 bg-gradient-to-l from-white to-transparent" />
                </div>

                {/* Results Grid */}
                {filteredProducts.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 mb-24">
                        {filteredProducts.map((product) => (
                            <ProductCard key={product.id} product={product} />
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-20 bg-[#FAFAF9] rounded-2xl border border-slate-200/80 mb-24">
                        <p className="text-slate-800 font-semibold">No matching listings found</p>
                        <p className="text-xs text-slate-500 mt-1">
                            Try searching another keyword, Dhivehi term, or Item Code (e.g. KND-101).
                        </p>
                        <button
                            type="button"
                            onClick={resetFilters}
                            className="mt-4 px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold"
                        >
                            Show All Listings
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}

export default function Shop() {
    return (
        <Suspense
            fallback={
                <div className="p-10 text-center text-sm text-slate-500">
                    Loading KandiStore...
                </div>
            }
        >
            <ShopContent />
        </Suspense>
    );
}
