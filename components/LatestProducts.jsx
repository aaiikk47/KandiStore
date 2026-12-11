"use client";

import React from "react";
import Link from "next/link";
import Title from "./Title";
import ProductCard from "./ProductCard";
import { useSelector } from "react-redux";

const LatestProducts = () => {
    const products = useSelector((state) => state.product.list);
    const stores = useSelector((state) => state.marketplace.stores);
    const bannedStoreIds = new Set(stores.filter((s) => s.isBanned).map((s) => s.id));

    const visibleItems = products
        .filter((p) => !p.isHidden && p.listingType !== "ANNOUNCEMENT" && !bannedStoreIds.has(p.storeId))
        .slice()
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const displayQuantity = 8;

    return (
        <div className="px-4 sm:px-6 my-14 max-w-7xl mx-auto">
            <Title
                title="Latest Listings in Kanditheemu"
                description={`Showing ${Math.min(displayQuantity, visibleItems.length)} of ${visibleItems.length} active listings`}
                href="/shop"
            />
            {visibleItems.length === 0 ? (
                <div className="mt-8 bg-[#F6F9FF] border border-slate-200/80 rounded-2xl p-10 text-center">
                    <p className="text-base font-semibold text-slate-900">
                        No listings yet
                    </p>
                    <p className="text-sm text-slate-500 mt-1">
                        Be the first to post an item, poster, or island announcement on KandiStore.
                    </p>
                    <Link
                        href="/store/add-product"
                        className="inline-flex items-center justify-center mt-5 px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors"
                    >
                        Post First Listing Free
                    </Link>
                </div>
            ) : (
                <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
                    {visibleItems.slice(0, displayQuantity).map((product) => (
                        <ProductCard key={product.id} product={product} />
                    ))}
                </div>
            )}
        </div>
    );
};

export default LatestProducts;
