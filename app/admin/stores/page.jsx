"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useDispatch } from "react-redux";
import toast from "react-hot-toast";
import { toggleBanStore } from "@/lib/features/marketplace/marketplaceSlice";
import { getBusinessTypeMeta } from "@/lib/kanditheemu";
import { mapStoreFromDb } from "@/lib/supabase/mappers";
import AppIcon from "@/components/AppIcon";

export default function AdminStores() {
    const dispatch = useDispatch();
    const [stores, setStores] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");

    const loadStores = async () => {
        try {
            const res = await fetch("/api/admin/stores", { cache: "no-store" });
            const data = await res.json();
            if (res.ok && Array.isArray(data.stores)) {
                setStores(
                    data.stores.map((row) => ({
                        ...mapStoreFromDb(row),
                        listingCount: row.listing_count || 0,
                    }))
                );
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadStores();
    }, []);

    const filteredStores = stores.filter((s) => {
        if (!search.trim()) return true;
        const q = search.trim().toLowerCase();
        return (
            s.name?.toLowerCase().includes(q) ||
            s.username?.toLowerCase().includes(q) ||
            s.contact?.toLowerCase().includes(q) ||
            s.email?.toLowerCase().includes(q)
        );
    });

    const handleToggleBan = async (store) => {
        const nextBanned = !store.isBanned;
        const res = await fetch("/api/admin/stores", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                storeId: store.id,
                isBanned: nextBanned,
                bannedReason: "Violated KandiStore community rules",
            }),
        });
        const data = await res.json();
        if (!res.ok) {
            toast.error(data.error || "Could not update seller status");
            return;
        }

        dispatch(
            toggleBanStore({
                storeId: store.id,
                isBanned: nextBanned,
                reason: "Violated KandiStore community rules",
            })
        );
        setStores((prev) =>
            prev.map((s) =>
                s.id === store.id ? { ...s, isBanned: nextBanned, isActive: !nextBanned } : s
            )
        );
        toast.success(
            nextBanned
                ? `Banned ${store.name} — all their listings are now hidden.`
                : `Unbanned ${store.name} — their listings are visible again.`
        );
    };

    return (
        <div className="max-w-5xl pb-20 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-950">
                        Master Seller Directory ({stores.length})
                    </h1>
                    <p className="text-sm text-slate-500">
                        Sellers publish instantly without approval wait. Ban any seller who violates
                        island community rules to hide their listings immediately.
                    </p>
                </div>

                <div className="flex items-center gap-2 bg-white border border-slate-200 px-3.5 py-2 rounded-lg w-full sm:w-72">
                    <AppIcon name="search" size={15} color="muted" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search seller name or mobile..."
                        className="text-sm outline-none w-full"
                    />
                </div>
            </div>

            {loading ? (
                <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
                    Loading registered sellers from Supabase...
                </div>
            ) : filteredStores.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
                    No registered sellers found yet.
                </div>
            ) : (
                <div className="space-y-3">
                    {filteredStores.map((store) => {
                        const biz = getBusinessTypeMeta(store.businessType);

                        return (
                            <div
                                key={store.id}
                                className={`bg-white border rounded-xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                                    store.isBanned ? "border-rose-200 bg-rose-50/30" : "border-slate-200"
                                }`}
                            >
                                <div className="flex items-start gap-3.5">
                                    <Image
                                        src={store.logo}
                                        alt={store.name}
                                        width={56}
                                        height={56}
                                        className="size-14 rounded-lg object-cover border border-slate-200 shrink-0"
                                    />
                                    <div>
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <Link
                                                href={`/shop/${store.username}`}
                                                dir="auto"
                                                className="font-semibold text-slate-950 hover:text-emerald-700 inline-flex items-center gap-1.5"
                                            >
                                                <span className="leading-snug">{store.name}</span>
                                                <AppIcon
                                                    name="external-link"
                                                    size={13}
                                                    color="muted"
                                                    className="shrink-0"
                                                />
                                            </Link>
                                            <span className={`text-[10px] font-medium px-2 py-0.5 rounded ${biz.badgeClass}`}>
                                                {biz.label}
                                            </span>
                                            {store.isBanned ? (
                                                <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-rose-50 border border-rose-200 text-rose-700">
                                                    Banned
                                                </span>
                                            ) : (
                                                <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800">
                                                    Active
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-xs text-slate-500 mt-1">
                                            @{store.username} · {store.contact} · {store.email}
                                        </p>
                                        <p className="text-xs text-slate-500 mt-0.5">
                                            {store.listingCount} listing
                                            {store.listingCount === 1 ? "" : "s"} ·{" "}
                                            {store.offersDelivery ? "Offers Delivery" : "Pickup Only"}
                                        </p>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => handleToggleBan(store)}
                                    className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 shrink-0 active:scale-[0.98] transition-transform duration-150 ${
                                        store.isBanned
                                            ? "bg-emerald-700 hover:bg-emerald-800 text-white"
                                            : "bg-rose-600 hover:bg-rose-700 text-white"
                                    }`}
                                >
                                    <AppIcon
                                        name={store.isBanned ? "shield" : "ban"}
                                        size={15}
                                        color="white"
                                    />
                                    <span>{store.isBanned ? "Unban Seller" : "Ban Seller"}</span>
                                </button>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
