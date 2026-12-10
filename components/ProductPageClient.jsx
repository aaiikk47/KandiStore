"use client";

import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import ProductDescription from "@/components/ProductDescription";
import ProductDetails from "@/components/ProductDetails";
import SellerReviews from "@/components/SellerReviews";
import { createClient } from "@/lib/supabase/client";
import { mapProductFromDb } from "@/lib/supabase/mappers";

export default function ProductPageClient({ productId, initialProduct = null }) {
    const products = useSelector((state) => state.product.list);
    const stores = useSelector((state) => state.marketplace.stores);

    const reduxProduct = products.find((p) => p.id === productId) || null;
    const [fetchedProduct, setFetchedProduct] = useState(initialProduct);
    const [loading, setLoading] = useState(!reduxProduct && !initialProduct);

    const product = reduxProduct || fetchedProduct;

    useEffect(() => {
        window.scrollTo(0, 0);
    }, [productId]);

    useEffect(() => {
        if (reduxProduct || fetchedProduct) {
            setLoading(false);
            return;
        }
        const isUuid =
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(productId || "");
        if (!isUuid) {
            setLoading(false);
            return;
        }

        let cancelled = false;
        const supabase = createClient();
        supabase
            .from("products")
            .select("*, stores(*)")
            .eq("id", productId)
            .maybeSingle()
            .then(({ data }) => {
                if (!cancelled && data) {
                    setFetchedProduct(mapProductFromDb(data));
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [productId, reduxProduct, fetchedProduct]);

    if (loading) {
        return (
            <div className="mx-4 sm:mx-6 animate-pulse">
                <div className="max-w-7xl mx-auto py-8">
                    <div className="h-4 w-48 bg-slate-200 rounded mb-6" />
                    <div className="flex max-lg:flex-col gap-8 lg:gap-12">
                        <div className="lg:w-[48%] h-[320px] sm:h-[420px] bg-slate-100 rounded-2xl" />
                        <div className="flex-1 space-y-4">
                            <div className="h-6 w-32 bg-slate-200 rounded" />
                            <div className="h-8 w-3/4 bg-slate-200 rounded" />
                            <div className="h-8 w-40 bg-slate-200 rounded" />
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (!product) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center p-6 text-sm text-slate-500">
                Listing not found.
            </div>
        );
    }

    const store = stores.find((s) => s.id === product.storeId) || product.store;

    return (
        <div className="mx-4 sm:mx-6">
            <div className="max-w-7xl mx-auto">
                <div className="text-slate-500 text-xs sm:text-sm mt-6 mb-5">
                    Home / Browse / {product.category}
                </div>
                <ProductDetails product={product} />
                <ProductDescription product={product} />
                {store?.id && (
                    <div className="my-12 pt-8 border-t border-slate-200">
                        <SellerReviews
                            storeId={store.id}
                            storeName={store.name}
                            storeUserId={store.userId}
                            productId={product.id}
                        />
                    </div>
                )}
            </div>
        </div>
    );
}
