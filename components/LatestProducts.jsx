"use client";

import React from "react";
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
            <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
                {visibleItems.slice(0, displayQuantity).map((product) => (
                    <ProductCard key={product.id} product={product} />
                ))}
            </div>
        </div>
    );
};

export default LatestProducts;
