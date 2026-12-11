"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";
import {
    toggleProductStock,
    toggleProductHidden,
    deleteProduct,
} from "@/lib/features/product/productSlice";
import { formatPriceMVR, shareListingToViber } from "@/lib/kanditheemu";
import { createClient } from "@/lib/supabase/client";
import AppIcon from "@/components/AppIcon";

export default function StoreManageProducts() {
    const dispatch = useDispatch();
    const products = useSelector((state) => state.product.list);
    const stores = useSelector((state) => state.marketplace.stores);
    const currentSellerStoreId = useSelector((state) => state.marketplace.currentSellerStoreId);
    const authUser = useSelector((state) => state.marketplace.authUser);

    const store = stores.find(
        (s) => s.id === currentSellerStoreId || (authUser && s.userId === authUser.id)
    );
    const myProducts = products.filter((p) => p.storeId === store?.id);

    const handleShareViber = async (product) => {
        const res = await shareListingToViber(product);
        if (res.method === "viber-fallback") {
            toast.success(`Copied ${product.itemCode} details & link! Opening Viber...`);
        } else if (res.method === "native-file" || res.method === "native-text") {
            toast.success(`Shared ${product.itemCode}!`);
        }
    };

    const handleToggleStock = async (product) => {
        const supabase = createClient();
        const nextStock = !product.inStock;
        const { error } = await supabase
            .from("products")
            .update({ in_stock: nextStock })
            .eq("id", product.id);

        if (error) {
            toast.error(error.message);
            return;
        }
        dispatch(toggleProductStock(product.id));
        toast.success(
            nextStock
                ? `${product.itemCode} marked as In Stock`
                : `${product.itemCode} marked as Sold Out`
        );
    };

    const handleToggleHidden = async (product) => {
        const supabase = createClient();
        const nextHidden = !product.isHidden;
        const { error } = await supabase
            .from("products")
            .update({ is_hidden: nextHidden })
            .eq("id", product.id);

        if (error) {
            toast.error(error.message);
            return;
        }
        dispatch(toggleProductHidden(product.id));
        toast.success(
            nextHidden
                ? `${product.itemCode} is now hidden from buyers`
                : `${product.itemCode} is now visible to buyers`
        );
    };

    const [productToDelete, setProductToDelete] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const handleConfirmDelete = async () => {
        if (!productToDelete || deleting) return;
        setDeleting(true);
        try {
            const supabase = createClient();
            const { error } = await supabase
                .from("products")
                .delete()
                .eq("id", productToDelete.id);
            if (error) {
                toast.error(error.message);
                return;
            }
            dispatch(deleteProduct(productToDelete.id));
            toast.success(`Removed ${productToDelete.itemCode}`);
            setProductToDelete(null);
        } finally {
            setDeleting(false);
        }
    };

    return (
        <div className="max-w-5xl pb-16 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-950">
                        My Listings ({myProducts.length})
                    </h1>
                    <p className="text-sm text-slate-500">
                        Toggle Sold Out in 1 tap, copy Viber share posts, or remove old listings.
                    </p>
                </div>
                <Link
                    href="/store/add-product"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 active:scale-[0.98] text-white text-sm font-semibold transition-transform duration-150"
                >
                    <AppIcon name="plus" size={16} color="white" />
                    <span>Post New</span>
                </Link>
            </div>

            {myProducts.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
                    <p className="text-slate-600 font-medium">You haven&apos;t posted any listings yet.</p>
                    <Link
                        href="/store/add-product"
                        className="inline-block mt-4 px-5 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-semibold"
                    >
                        Post Your First Item
                    </Link>
                </div>
            ) : (
                <div className="space-y-3">
                    {myProducts.map((product) => (
                        <div
                            key={product.id}
                            className="relative bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                            <button
                                type="button"
                                onClick={() => setProductToDelete(product)}
                                aria-label={`Remove ${product.name}`}
                                className="absolute top-3 right-3 p-2 rounded-lg hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors duration-150"
                                title="Remove listing"
                            >
                                <AppIcon name="trash" size={15} color="rose" />
                            </button>

                            <div className="flex items-center gap-3.5 pr-9 sm:pr-0">
                                {product.images?.[0] ? (
                                    <Image
                                        src={product.images[0]}
                                        alt={product.name}
                                        width={64}
                                        height={64}
                                        className="size-16 rounded-lg object-contain bg-[#F8F8F7] border border-slate-200/80 p-1 shrink-0"
                                    />
                                ) : (
                                    <div className="size-16 rounded-lg bg-[#F8F8F7] border border-slate-200/80 flex flex-col items-center justify-center text-slate-400 shrink-0">
                                        <AppIcon name="image" size={18} color="light" />
                                        <span className="text-[9px] mt-0.5">No Image</span>
                                    </div>
                                )}
                                <div>
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-slate-950 text-white">
                                            {product.itemCode}
                                        </span>
                                        {product.isHidden && (
                                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-200 text-slate-700">
                                                Hidden
                                            </span>
                                        )}
                                        {product.listingType === "ANNOUNCEMENT" && (
                                            <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-900">
                                                Announcement
                                            </span>
                                        )}
                                        <span
                                            className={`text-[11px] font-semibold px-2 py-0.5 rounded ${
                                                product.inStock
                                                    ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                                                    : "bg-rose-50 text-rose-700 border border-rose-200"
                                            }`}
                                        >
                                            {product.inStock
                                                ? product.listingType === "ANNOUNCEMENT"
                                                    ? "Active"
                                                    : "In Stock"
                                                : product.listingType === "ANNOUNCEMENT"
                                                ? "Closed"
                                                : "Sold Out"}
                                        </span>
                                    </div>
                                    <Link
                                        href={`/product/${product.id}`}
                                        dir="auto"
                                        className="font-semibold text-slate-900 hover:text-emerald-700 text-sm sm:text-base mt-1 inline-flex items-center gap-1.5"
                                    >
                                        <span>{product.name}</span>
                                        <AppIcon name="external-link" size={13} color="muted" />
                                    </Link>
                                    <p className="text-xs text-slate-500 mt-0.5">
                                        {product.listingType === "ANNOUNCEMENT"
                                            ? "Community Notice"
                                            : formatPriceMVR(product.price)}{" "}
                                        · {product.category}
                                    </p>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0 sm:pr-9">
                                <button
                                    type="button"
                                    onClick={() => handleToggleStock(product)}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors duration-150 ${
                                        product.inStock
                                            ? "bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200"
                                            : "bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200"
                                    }`}
                                >
                                    {product.inStock ? "Mark Sold Out" : "Mark In Stock"}
                                </button>

                                <button
                                    type="button"
                                    onClick={() => handleToggleHidden(product)}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors duration-150 ${
                                        product.isHidden
                                            ? "bg-slate-900 hover:bg-slate-800 text-white"
                                            : "bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200"
                                    }`}
                                >
                                    <AppIcon
                                        name={product.isHidden ? "eye" : "eye-off"}
                                        size={13}
                                        color={product.isHidden ? "white" : "slate"}
                                    />
                                    <span>{product.isHidden ? "Unhide" : "Hide"}</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => handleShareViber(product)}
                                    className="px-3 py-1.5 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-900 border border-purple-200 text-xs font-semibold flex items-center gap-1.5"
                                >
                                    <AppIcon name="share" size={13} color="purple" />
                                    <span>Share Viber</span>
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {productToDelete && (
                <div
                    className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
                    onClick={() => !deleting && setProductToDelete(null)}
                >
                    <div
                        className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl p-6 shadow-xl space-y-4"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-start gap-3">
                            <div className="size-10 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center shrink-0">
                                <AppIcon name="trash" size={18} color="rose" />
                            </div>
                            <div>
                                <h2 className="text-base font-bold text-slate-950">
                                    Delete Listing?
                                </h2>
                                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                                    Are you sure you want to delete{" "}
                                    <strong className="text-slate-800" dir="auto">
                                        {productToDelete.name}
                                    </strong>{" "}
                                    ({productToDelete.itemCode})? This cannot be undone.
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center justify-end gap-2 pt-2">
                            <button
                                type="button"
                                disabled={deleting}
                                onClick={() => setProductToDelete(null)}
                                className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold disabled:opacity-60"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={deleting}
                                onClick={handleConfirmDelete}
                                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-semibold disabled:opacity-60"
                            >
                                {deleting ? "Deleting..." : "Yes, Delete"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
