"use client";

import Link from "next/link";
import { useSelector } from "react-redux";
import { getBusinessTypeMeta } from "@/lib/kanditheemu";
import AppIcon from "./AppIcon";

export default function AnnouncementsStrip() {
    const products = useSelector((state) => state.product.list);
    const stores = useSelector((state) => state.marketplace.stores);

    const bannedStoreIds = new Set(stores.filter((s) => s.isBanned).map((s) => s.id));
    const announcements = products.filter(
        (p) => !p.isHidden && p.listingType === "ANNOUNCEMENT" && p.inStock && !bannedStoreIds.has(p.storeId)
    );

    if (announcements.length === 0) return null;

    return (
        <section className="px-4 sm:px-6 my-10 max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                    <span className="size-9 rounded-lg bg-amber-50 border border-amber-200/80 flex items-center justify-center">
                        <AppIcon name="megaphone" size={18} color="amberDark" />
                    </span>
                    <div>
                        <h2 className="text-lg sm:text-xl font-semibold text-slate-950 tracking-tight">
                            Island Announcements
                        </h2>
                        <p className="text-xs text-slate-500">
                            Harbor arrivals, cargo boats, shop notices &amp; community updates
                        </p>
                    </div>
                </div>
                <Link
                    href="/shop?type=ANNOUNCEMENT"
                    className="text-xs sm:text-sm font-medium text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
                >
                    <span>View all</span>
                    <AppIcon name="arrow-right" size={14} color="emerald" />
                </Link>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
                {announcements.slice(0, 4).map((item) => {
                    const store = stores.find((s) => s.id === item.storeId) || item.store;
                    const biz = getBusinessTypeMeta(store?.businessType);
                    return (
                        <Link
                            key={item.id}
                            href={`/product/${item.id}`}
                            className="group p-4 rounded-xl border border-slate-200/90 bg-white hover:border-amber-300 transition-colors duration-150 flex flex-col justify-between gap-2"
                        >
                            <div className="flex items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-900 text-white">
                                    {item.itemCode}
                                </span>
                                <span className={`text-[11px] font-medium px-2 py-0.5 rounded ${biz.badgeClass}`}>
                                    {store?.name || "Resident"}
                                </span>
                            </div>
                            <h3 className="font-semibold text-slate-900 group-hover:text-emerald-700 transition-colors duration-150 text-sm sm:text-base text-left">
                                <span dir="auto">{item.name}</span>
                            </h3>
                            {item.description && (
                                <p dir="auto" className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                                    {item.description}
                                </p>
                            )}
                        </Link>
                    );
                })}
            </div>
        </section>
    );
}
