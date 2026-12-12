"use client";

import { useEffect } from "react";
import ProductCard from "@/components/ProductCard";
import AppIcon from "@/components/AppIcon";
import SellerReviews from "@/components/SellerReviews";
import SellerFollowActions from "@/components/SellerFollowActions";
import { Users } from "lucide-react";
import { useParams } from "next/navigation";
import { useSelector } from "react-redux";
import Image from "next/image";
import toast from "react-hot-toast";
import { getBusinessTypeMeta, buildViberDeepLink } from "@/lib/kanditheemu";
import { trackEvent } from "@/lib/analytics";

export default function StoreShop() {
    const { username } = useParams();
    const stores = useSelector((state) => state.marketplace.stores);
    const products = useSelector((state) => state.product.list);

    const storeInfo = stores.find((s) => s.username === username);

    useEffect(() => {
        if (!storeInfo?.id || storeInfo.isBanned) return;
        trackEvent("store_view", {
            storeId: storeInfo.id,
            meta: { username: storeInfo.username },
        });
    }, [storeInfo?.id, storeInfo?.isBanned, storeInfo?.username]);

    if (!storeInfo) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center p-6 text-center">
                <div>
                    <h1 className="text-2xl font-semibold text-slate-900">Seller Not Found</h1>
                    <p className="text-sm text-slate-500 mt-1">
                        No seller profile matches @{username}.
                    </p>
                </div>
            </div>
        );
    }

    if (storeInfo.isBanned) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center p-6 text-center">
                <div className="max-w-md bg-rose-50 border border-rose-200 rounded-2xl p-6">
                    <div className="flex justify-center mb-2">
                        <AppIcon name="ban" size={32} color="rose" />
                    </div>
                    <h1 className="text-xl font-semibold text-rose-900">Seller Account Suspended</h1>
                    <p className="text-sm text-rose-700 mt-1">
                        This seller profile has been suspended by KandiStore admins.
                    </p>
                </div>
            </div>
        );
    }

    const storeProducts = products.filter((p) => p.storeId === storeInfo.id && !p.isHidden);
    const biz = getBusinessTypeMeta(storeInfo.businessType);
    const followerCount = Number(storeInfo.followerCount || 0);

    return (
        <div className="min-h-[70vh] mx-4 sm:mx-6 my-8">
            <div className="max-w-7xl mx-auto">
                {/* Store Profile Header */}
                <div className="bg-[#FAFAF9] border border-slate-200/90 rounded-2xl p-6 md:p-8 flex flex-col md:flex-row items-center md:items-start gap-6">
                    <Image
                        src={storeInfo.logo || "/logo-website-256.png"}
                        alt={storeInfo.name}
                        className="size-28 sm:size-32 object-contain bg-white p-1 border-2 border-white shadow-xs rounded-2xl shrink-0"
                        width={200}
                        height={200}
                    />
                    <div className="flex-1 text-center md:text-left">
                        <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                            <h1 dir="auto" className="text-2xl sm:text-3xl font-bold text-slate-950">
                                {storeInfo.name}
                            </h1>
                            <span className={`text-xs font-medium px-2.5 py-0.5 rounded ${biz.badgeClass}`}>
                                {biz.label}
                            </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">@{storeInfo.username}</p>
                        {storeInfo.description && (
                            <p dir="auto" className="text-sm text-slate-600 mt-3 max-w-2xl leading-relaxed">
                                {storeInfo.description}
                            </p>
                        )}

                        <div className="flex flex-wrap justify-center md:justify-start gap-4 mt-4 text-xs sm:text-sm text-slate-600">
                            <span className="flex items-center gap-1.5 font-semibold text-slate-900">
                                <Users className="size-4 text-emerald-700" />
                                <span>
                                    {followerCount} {followerCount === 1 ? "Follower" : "Followers"}
                                </span>
                            </span>
                            <span className="flex items-center gap-1.5">
                                <AppIcon name="location" size={15} color="muted" />
                                <span>{storeInfo.address || "Kanditheemu"}</span>
                            </span>
                            <span className="flex items-center gap-1.5">
                                <AppIcon name="mail" size={15} color="muted" />
                                <span>{storeInfo.email}</span>
                            </span>
                            {storeInfo.offersDelivery && (
                                <span className="flex items-center gap-1.5 text-emerald-700 font-medium">
                                    <AppIcon name="delivery" size={15} color="emerald" />
                                    <span>{storeInfo.deliveryNote || "Island Delivery Available"}</span>
                                </span>
                            )}
                        </div>

                        {/* Follow, Alerts & Contact Actions */}
                        <div className="mt-5 flex flex-wrap items-center justify-center md:justify-start gap-2.5">
                            <SellerFollowActions store={storeInfo} />
                            {storeInfo.contact && (
                                <>
                                    <a
                                        href={buildViberDeepLink(storeInfo.contact)}
                                        target="_blank"
                                        rel="noreferrer"
                                        onClick={() =>
                                            trackEvent("viber_click", {
                                                storeId: storeInfo.id,
                                                meta: { source: "store_profile" },
                                            })
                                        }
                                        className="px-4 py-2 rounded-lg bg-purple-700 hover:bg-purple-800 active:scale-[0.98] text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-transform duration-150"
                                    >
                                        <AppIcon name="chat" size={15} color="white" />
                                        <span>Viber Seller</span>
                                    </a>
                                    <a
                                        href={`tel:${storeInfo.contact}`}
                                        onClick={() =>
                                            trackEvent("call_click", {
                                                storeId: storeInfo.id,
                                                meta: { source: "store_profile" },
                                            })
                                        }
                                        className="px-4 py-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 active:scale-[0.98] text-slate-900 text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-transform duration-150"
                                    >
                                        <AppIcon name="phone" size={15} color="ink" />
                                        <span>Call {storeInfo.contact}</span>
                                    </a>
                                </>
                            )}
                        </div>

                        {(storeInfo.bmlAccountNumber || storeInfo.mibAccountNumber || storeInfo.acceptsCash) && (
                            <div className="mt-4 flex flex-wrap justify-center md:justify-start gap-2 text-xs text-slate-700">
                                {storeInfo.acceptsCash && (
                                    <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 inline-flex items-center gap-1.5">
                                        <AppIcon name="cash" size={14} color="emerald" />
                                        <span>Cash Accepted</span>
                                    </span>
                                )}
                                {storeInfo.bmlAccountNumber && (
                                    <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 inline-flex items-center gap-2">
                                        <AppIcon name="bank" size={14} color="rose" />
                                        <span>
                                            BML: <strong>{storeInfo.bmlAccountNumber}</strong> ({storeInfo.bmlAccountName})
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                navigator.clipboard?.writeText(storeInfo.bmlAccountNumber);
                                                trackEvent("copy_bank_account", {
                                                    storeId: storeInfo.id,
                                                    meta: { bank: "BML" },
                                                });
                                                toast.success("BML account number copied!");
                                            }}
                                            className="inline-flex items-center gap-1 text-emerald-700 font-semibold hover:underline"
                                        >
                                            <AppIcon name="copy" size={12} color="emerald" />
                                            <span>Copy</span>
                                        </button>
                                    </span>
                                )}
                                {storeInfo.mibAccountNumber && (
                                    <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 inline-flex items-center gap-2">
                                        <AppIcon name="bank" size={14} color="emerald" />
                                        <span>
                                            MIB: <strong>{storeInfo.mibAccountNumber}</strong> ({storeInfo.mibAccountName})
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                navigator.clipboard?.writeText(storeInfo.mibAccountNumber);
                                                trackEvent("copy_bank_account", {
                                                    storeId: storeInfo.id,
                                                    meta: { bank: "MIB" },
                                                });
                                                toast.success("MIB account number copied!");
                                            }}
                                            className="inline-flex items-center gap-1 text-emerald-700 font-semibold hover:underline"
                                        >
                                            <AppIcon name="copy" size={12} color="emerald" />
                                            <span>Copy</span>
                                        </button>
                                    </span>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {/* Seller Listings */}
                <div className="mt-10 mb-14">
                    <h2 className="text-xl font-semibold text-slate-950 mb-5">
                        Listings from {storeInfo.name} ({storeProducts.length})
                    </h2>
                    {storeProducts.length > 0 ? (
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
                            {storeProducts.map((product) => (
                                <ProductCard key={product.id} product={product} />
                            ))}
                        </div>
                    ) : (
                        <p className="text-sm text-slate-500">No items posted yet.</p>
                    )}
                </div>

                {/* Seller Reviews & 5-Star Ratings */}
                <div className="pt-8 pb-20 border-t border-slate-200">
                    <SellerReviews
                        storeId={storeInfo.id}
                        storeName={storeInfo.name}
                        storeUserId={storeInfo.userId}
                    />
                </div>
            </div>
        </div>
    );
}
