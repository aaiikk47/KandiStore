"use client";

import ProductDescription from "@/components/ProductDescription";
import ProductDetails from "@/components/ProductDetails";
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";

export default function ProductPageClient({ productId, initialProduct = null }) {
    const products = useSelector((state) => state.product.list);
    const [product, setProduct] = useState(initialProduct);

    useEffect(() => {
        const found = products.find((p) => p.id === productId);
        if (found) {
            setProduct(found);
        } else if (initialProduct) {
            setProduct(initialProduct);
        }
        window.scrollTo(0, 0);
    }, [productId, products, initialProduct]);

    if (!product) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center p-6 text-sm text-slate-500">
                Listing not found.
            </div>
        );
    }

    return (
        <div className="mx-4 sm:mx-6">
            <div className="max-w-7xl mx-auto">
                <div className="text-slate-500 text-xs sm:text-sm mt-6 mb-5">
                    Home / Browse / {product.category}
                </div>
                <ProductDetails product={product} />
                <ProductDescription product={product} />
            </div>
        </div>
    );
}
