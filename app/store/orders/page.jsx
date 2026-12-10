"use client";

import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";
import { updateBuyNowStatus } from "@/lib/features/marketplace/marketplaceSlice";
import { buildViberDeepLink, formatPriceMVR, formatShortDateTime } from "@/lib/kanditheemu";
import { createClient } from "@/lib/supabase/client";
import AppIcon from "@/components/AppIcon";
import CustomSelect from "@/components/CustomSelect";

const STATUS_OPTIONS = ["NEW", "CONTACTED", "COMPLETED", "CANCELLED"];

const STATUS_BADGE = {
    NEW: "bg-amber-50 text-amber-900 border border-amber-200",
    CONTACTED: "bg-blue-50 text-blue-900 border border-blue-200",
    COMPLETED: "bg-emerald-50 text-emerald-900 border border-emerald-200",
    CANCELLED: "bg-slate-100 text-slate-600 border border-slate-200",
};

export default function StoreOrders() {
    const dispatch = useDispatch();
    const stores = useSelector((state) => state.marketplace.stores);
    const currentSellerStoreId = useSelector((state) => state.marketplace.currentSellerStoreId);
    const authUser = useSelector((state) => state.marketplace.authUser);
    const buyNowRequests = useSelector((state) => state.marketplace.buyNowRequests);

    const [filter, setFilter] = useState("ALL");

    const store = stores.find(
        (s) => s.id === currentSellerStoreId || (authUser && s.userId === authUser.id)
    );
    const myRequests = buyNowRequests.filter((r) => r.storeId === store?.id);
    const visibleRequests =
        filter === "ALL" ? myRequests : myRequests.filter((r) => r.status === filter);

    const handleStatusChange = async (requestId, status) => {
        const supabase = createClient();
        const { error } = await supabase
            .from("buy_now_requests")
            .update({ status })
            .eq("id", requestId);

        if (error) {
            toast.error(error.message);
            return;
        }
        dispatch(updateBuyNowStatus({ requestId, status }));
        toast.success(`Order marked as ${status}`);
    };

    return (
        <div className="max-w-5xl pb-16 space-y-5">
            <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-950">
                    Buy Now Orders ({myRequests.length})
                </h1>
                <p className="text-sm text-slate-500">
                    When a buyer taps Buy Now, their name, mobile number, and item code appear here.
                </p>
            </div>

            <div className="flex flex-wrap gap-2">
                {["ALL", ...STATUS_OPTIONS].map((tab) => (
                    <button
                        key={tab}
                        type="button"
                        onClick={() => setFilter(tab)}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors duration-150 ${
                            filter === tab
                                ? "bg-slate-950 text-white"
                                : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                        }`}
                    >
                        {tab}
                    </button>
                ))}
            </div>

            {visibleRequests.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
                    No Buy Now requests in this tab.
                </div>
            ) : (
                <div className="space-y-3">
                    {visibleRequests.map((req) => (
                        <div
                            key={req.id}
                            className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                        >
                            <div className="space-y-1.5">
                                <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-xs font-bold px-2.5 py-0.5 rounded bg-slate-950 text-white">
                                        {req.itemCode}
                                    </span>
                                    <span
                                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded ${
                                            STATUS_BADGE[req.status] || STATUS_BADGE.NEW
                                        }`}
                                    >
                                        {req.status}
                                    </span>
                                    <span className="text-xs text-slate-400">
                                        {formatShortDateTime(req.createdAt)}
                                    </span>
                                </div>

                                <p className="text-base font-semibold text-slate-950">
                                    {req.buyerName}{" "}
                                    <span className="text-sm font-normal text-slate-600">
                                        ({req.buyerMobile})
                                    </span>
                                </p>

                                <p dir="auto" className="text-sm text-slate-700">
                                    {req.productName} ·{" "}
                                    <span className="font-semibold text-emerald-700">
                                        {formatPriceMVR(req.price)}
                                    </span>
                                </p>

                                <div className="flex items-center gap-3 text-xs text-slate-500 flex-wrap">
                                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                                        <AppIcon
                                            name={req.wantsDelivery ? "delivery" : "shop"}
                                            size={14}
                                            color={req.wantsDelivery ? "emerald" : "muted"}
                                        />
                                        <span>
                                            {req.wantsDelivery ? "Delivery Requested" : "Pickup"}
                                        </span>
                                    </span>
                                    {req.note && (
                                        <span dir="auto" className="italic text-slate-600">
                                            Note: &ldquo;{req.note}&rdquo;
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0 w-full md:w-auto">
                                <CustomSelect
                                    size="md"
                                    ariaLabel="Order status"
                                    value={req.status}
                                    onChange={(e) => handleStatusChange(req.id, e.target.value)}
                                    options={STATUS_OPTIONS}
                                    className="flex-1 md:flex-none md:w-32"
                                />

                                <a
                                    href={`tel:${req.buyerMobile}`}
                                    className="h-9 px-3.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0"
                                >
                                    <AppIcon name="phone" size={14} color="ink" />
                                    <span>Call</span>
                                </a>

                                <a
                                    href={buildViberDeepLink(req.buyerMobile)}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="h-9 px-3.5 rounded-lg bg-purple-700 hover:bg-purple-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0"
                                >
                                    <AppIcon name="chat" size={14} color="white" />
                                    <span>Viber</span>
                                </a>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
