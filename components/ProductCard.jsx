"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSelector } from "react-redux";
import { formatPriceMVR, formatTimeAgo, getBusinessTypeMeta } from "@/lib/kanditheemu";
import AppIcon from "./AppIcon";

const ProductCard = ({ product }) => {
    const stores = useSelector((state) => state.marketplace.stores);
    const store = stores.find((s) => s.id === product.storeId) || product.store;
    const biz = getBusinessTypeMeta(store?.businessType);
    const isAnnouncement = product.listingType === "ANNOUNCEMENT";

    // Compute relative time on client after mount to avoid SSR hydration mismatch
    const [timeAgo, setTimeAgo] = useState("");
    useEffect(() => {
        setTimeAgo(formatTimeAgo(product.createdAt));
    }, [product.createdAt]);

    return (
        <Link
            href={`/product/${product.id}`}
            prefetch={true}
            className="group flex flex-col bg-white border border-slate-200/90 rounded-xl overflow-hidden hover:border-emerald-300 hover:shadow-sm transition-colors duration-150"
        >
            <div className="relative bg-[#F8F8F7] h-44 sm:h-52 w-full flex items-center justify-center overflow-hidden p-3">
                {product.images?.[0] ? (
                    <Image
                        width={500}
                        height={500}
                        className="max-h-full max-w-full w-auto h-auto object-contain group-hover:scale-[1.03] transition-transform duration-200"
                        src={product.images[0]}
                        alt={product.name}
                    />
                ) : (
                    <div className="flex flex-col items-center justify-center gap-1.5 text-slate-400">
                        <AppIcon name="image" size={28} color="light" />
                        <span className="text-xs font-medium">No Image</span>
                    </div>
                )}

                <span className="absolute top-2.5 left-2.5 text-[11px] font-bold px-2 py-0.5 rounded bg-slate-950/85 text-white tracking-wide">
                    {product.itemCode}
                </span>

                {!product.inStock ? (
                    <span className="absolute top-2.5 right-2.5 text-[11px] font-semibold px-2 py-0.5 rounded bg-rose-600 text-white">
                        Sold Out
                    </span>
                ) : isAnnouncement ? (
                    <span className="absolute top-2.5 right-2.5 text-[11px] font-semibold px-2 py-0.5 rounded bg-amber-600 text-white">
                        Notice
                    </span>
                ) : product.isPosterOnly ? (
                    <span className="absolute top-2.5 right-2.5 text-[11px] font-semibold px-2 py-0.5 rounded bg-indigo-600 text-white">
                        Poster
                    </span>
                ) : null}
            </div>

            <div className="p-3.5 flex flex-col flex-1 justify-between gap-2">
                <div>
                    <p
                        dir="auto"
                        className="text-sm font-semibold text-slate-900 line-clamp-2 group-hover:text-emerald-700 transition-colors duration-150"
                    >
                        {product.name}
                    </p>
                    {store && (
                        <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                            <span className="text-[11px] text-slate-500 truncate max-w-[130px]">
                                {store.name}
                            </span>
                            <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${biz.badgeClass}`}>
                                {biz.label.split(" / ")[0]}
                            </span>
                        </div>
                    )}
                    {timeAgo && (
                        <p className="text-[11px] text-slate-400 mt-1">
                            Listed {timeAgo}
                        </p>
                    )}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    {isAnnouncement ? (
                        <span className="text-xs font-medium text-amber-700">Read Notice</span>
                    ) : (
                        <span className="text-sm font-bold text-emerald-700">
                            {formatPriceMVR(product.price)}
                        </span>
                    )}
                    {store?.offersDelivery && !isAnnouncement && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded bg-emerald-50 text-emerald-800">
                            <AppIcon name="delivery" size={12} color="emerald" />
                            <span>Delivery</span>
                        </span>
                    )}
                </div>
            </div>
        </Link>
    );
};

export default ProductCard;
