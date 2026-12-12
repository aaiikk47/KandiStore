"use client";

import { useState } from "react";
import { useDispatch } from "react-redux";
import toast from "react-hot-toast";
import { addBuyNowRequest } from "@/lib/features/marketplace/marketplaceSlice";
import AppIcon from "./AppIcon";
import { trackEvent } from "@/lib/analytics";
import {
    formatPriceMVR,
    buildViberDeepLink,
    buildViberInquiryMessage,
} from "@/lib/kanditheemu";

export default function BuyNowModal({ product, store, onClose }) {
    const dispatch = useDispatch();
    const [buyerName, setBuyerName] = useState("");
    const [buyerMobile, setBuyerMobile] = useState("");
    const [wantsDelivery, setWantsDelivery] = useState(false);
    const [note, setNote] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);

    const copyAccount = async (label, number) => {
        trackEvent("copy_bank_account", {
            productId: product?.id,
            storeId: store?.id || product?.storeId,
            meta: { bank: label === "MIB" ? "MIB" : "BML" },
        });
        try {
            await navigator.clipboard.writeText(number);
            toast.success(`${label} account number copied!`);
        } catch {
            toast.error("Could not copy account number.");
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!buyerName.trim() || !buyerMobile.trim()) {
            toast.error("Please enter your name and mobile number.");
            return;
        }

        setSubmitting(true);
        try {
            const payload = {
                productId: product.id,
                storeId: store?.id || product.storeId,
                itemCode: product.itemCode,
                productName: product.name,
                price: product.price,
                buyerName: buyerName.trim(),
                buyerMobile: buyerMobile.trim(),
                wantsDelivery: Boolean(store?.offersDelivery && wantsDelivery),
                note: note.trim(),
            };

            const res = await fetch("/api/buy-now", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            const data = await res.json();

            dispatch(
                addBuyNowRequest({
                    id: data?.request?.id || `req_${Date.now()}`,
                    ...payload,
                    status: "NEW",
                    createdAt: new Date().toISOString(),
                })
            );

            setSubmitted(true);
            trackEvent("buy_now_submit", {
                productId: product.id,
                storeId: store?.id || product.storeId,
                category: product.category,
                meta: {
                    itemCode: product.itemCode,
                    wantsDelivery: Boolean(store?.offersDelivery && wantsDelivery),
                },
            });
            toast.success("Request sent! The seller will contact you shortly.");
        } catch {
            toast.error("Something went wrong. Try messaging the seller on Viber.");
        } finally {
            setSubmitting(false);
        }
    };

    const handleViberFallback = async () => {
        trackEvent("viber_click", {
            productId: product.id,
            storeId: store?.id || product.storeId,
            category: product.category,
            meta: { itemCode: product.itemCode, source: "buy_now_modal" },
        });
        const msg = buildViberInquiryMessage(product);
        try {
            await navigator.clipboard.writeText(msg);
            toast.success("Message with Item Code copied! Opening Viber...");
        } catch {
            // Optional clipboard
        }
        window.open(buildViberDeepLink(store?.contact), "_blank");
    };

    const SellerPaymentAndAddressBox = () =>
        store ? (
            <div className="p-3.5 rounded-xl bg-[#FAFAF9] border border-slate-200 space-y-2.5 text-xs">
                {/* Business Address */}
                <div className="flex items-start gap-2">
                    <AppIcon name="location" size={15} color="emerald" className="mt-0.5" />
                    <div>
                        <p className="font-semibold text-slate-900">
                            {store.name} — Business Address
                        </p>
                        <p dir="auto" className="text-slate-600">
                            {store.address || "Kanditheemu, Shaviyani Atoll"}
                        </p>
                    </div>
                </div>

                {/* Banking & Cash Details */}
                <div className="pt-2 border-t border-slate-200/80 space-y-1.5">
                    <p className="font-semibold text-slate-900 flex items-center gap-1.5">
                        <AppIcon name="bank" size={14} color="emerald" />
                        <span>Payment &amp; Banking Details</span>
                    </p>

                    {store.acceptsCash && (
                        <p className="text-slate-600 flex items-center gap-1.5">
                            <AppIcon name="cash" size={13} color="emerald" />
                            <span>Cash accepted on pickup / delivery</span>
                        </p>
                    )}

                    {store.bmlAccountNumber && (
                        <div className="flex items-center justify-between gap-2 bg-white px-2.5 py-2 rounded-lg border border-slate-200">
                            <div className="min-w-0">
                                <p className="font-semibold text-slate-900 truncate">
                                    BML: {store.bmlAccountNumber}
                                </p>
                                {store.bmlAccountName && (
                                    <p className="text-[11px] text-slate-500 truncate">
                                        {store.bmlAccountName}
                                    </p>
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={() => copyAccount("BML", store.bmlAccountNumber)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold shrink-0"
                            >
                                <AppIcon name="copy" size={12} color="emeraldDark" />
                                <span>Copy</span>
                            </button>
                        </div>
                    )}

                    {store.mibAccountNumber && (
                        <div className="flex items-center justify-between gap-2 bg-white px-2.5 py-2 rounded-lg border border-slate-200">
                            <div className="min-w-0">
                                <p className="font-semibold text-slate-900 truncate">
                                    MIB: {store.mibAccountNumber}
                                </p>
                                {store.mibAccountName && (
                                    <p className="text-[11px] text-slate-500 truncate">
                                        {store.mibAccountName}
                                    </p>
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={() => copyAccount("MIB", store.mibAccountNumber)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold shrink-0"
                            >
                                <AppIcon name="copy" size={12} color="emeraldDark" />
                                <span>Copy</span>
                            </button>
                        </div>
                    )}
                </div>
            </div>
        ) : null;

    return (
        <div
            onClick={onClose}
            className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-md w-full max-h-[90vh] overflow-y-auto p-6 relative"
            >
                <button
                    onClick={onClose}
                    aria-label="Close modal"
                    className="absolute top-4 right-4 p-1.5 rounded-lg hover:bg-slate-100 transition-colors duration-150"
                >
                    <AppIcon name="close" size={18} color="slate" />
                </button>

                {!submitted ? (
                    <>
                        <div className="mb-4">
                            <span className="inline-block text-xs font-semibold px-2.5 py-0.5 rounded bg-slate-900 text-white mb-2">
                                Code: {product.itemCode}
                            </span>
                            <h2 className="text-xl font-bold text-slate-950">Buy</h2>
                            <p dir="auto" className="text-sm text-slate-600 mt-1 line-clamp-2">
                                {product.name} —{" "}
                                <span className="font-semibold text-slate-900">
                                    {formatPriceMVR(product.price)}
                                </span>
                            </p>
                        </div>

                        <div className="mb-4">
                            <SellerPaymentAndAddressBox />
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-3.5">
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Your Full Name *
                                </label>
                                <input
                                    type="text"
                                    name="name"
                                    autoComplete="name"
                                    required
                                    value={buyerName}
                                    onChange={(e) => setBuyerName(e.target.value)}
                                    placeholder="e.g. Aishath / Ahmed"
                                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm outline-none focus:border-emerald-600"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Mobile / Viber Number *
                                </label>
                                <input
                                    type="tel"
                                    name="tel"
                                    autoComplete="tel"
                                    required
                                    value={buyerMobile}
                                    onChange={(e) => setBuyerMobile(e.target.value)}
                                    placeholder="e.g. 7781234"
                                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm outline-none focus:border-emerald-600"
                                />
                            </div>

                            {store?.offersDelivery && (
                                <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
                                    <label className="flex items-start gap-3 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={wantsDelivery}
                                            onChange={(e) => setWantsDelivery(e.target.checked)}
                                            className="mt-0.5 accent-emerald-700 size-4"
                                        />
                                        <div className="text-sm">
                                            <span className="font-semibold text-slate-900 flex items-center gap-1.5">
                                                <AppIcon name="delivery" size={16} color="emerald" />
                                                <span>Request Island Delivery</span>
                                            </span>
                                            {store.deliveryNote && (
                                                <p className="text-xs text-slate-600 mt-0.5">
                                                    {store.deliveryNote}
                                                </p>
                                            )}
                                        </div>
                                    </label>
                                </div>
                            )}

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    House Name / Note (Optional)
                                </label>
                                <input
                                    type="text"
                                    dir="auto"
                                    value={note}
                                    onChange={(e) => setNote(e.target.value)}
                                    placeholder="Quantity, preferred time, or house name"
                                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm outline-none focus:border-emerald-600"
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={submitting}
                                className="w-full py-3 rounded-lg bg-emerald-700 hover:bg-emerald-800 active:scale-[0.98] text-white font-semibold text-sm transition-transform duration-150 disabled:opacity-60"
                            >
                                {submitting ? "Sending request..." : "Confirm Buy Request"}
                            </button>
                        </form>
                    </>
                ) : (
                    <div className="space-y-4 py-2">
                        <div className="text-center">
                            <div className="size-12 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-3">
                                <AppIcon name="check" size={26} color="emerald" />
                            </div>
                            <h3 className="text-xl font-bold text-slate-950">Request Received</h3>
                            <p className="text-sm text-slate-600 mt-2">
                                Thank you,{" "}
                                <span className="font-semibold text-slate-900">{buyerName}</span>.{" "}
                                <span className="font-semibold text-slate-900">
                                    {store?.name || "The seller"}
                                </span>{" "}
                                has been notified and will contact you shortly on{" "}
                                <span className="font-semibold text-slate-900">{buyerMobile}</span>.
                            </p>
                            <div className="mt-3 p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                                Reference Item Code:{" "}
                                <span className="font-bold text-slate-950">{product.itemCode}</span>
                            </div>
                        </div>

                        <SellerPaymentAndAddressBox />

                        <div className="flex flex-col gap-2.5">
                            {store?.contact && (
                                <button
                                    onClick={handleViberFallback}
                                    className="w-full py-2.5 rounded-lg bg-purple-700 hover:bg-purple-800 active:scale-[0.98] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-transform duration-150"
                                >
                                    <AppIcon name="chat" size={16} color="white" />
                                    <span>Also Message Seller on Viber</span>
                                </button>
                            )}
                            {store?.contact && (
                                <a
                                    href={`tel:${store.contact}`}
                                    className="w-full py-2.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-semibold flex items-center justify-center gap-2"
                                >
                                    <AppIcon name="phone" size={15} color="ink" />
                                    <span>Call {store.contact}</span>
                                </a>
                            )}
                            <button
                                onClick={onClose}
                                className="w-full py-2 text-xs font-medium text-slate-500 hover:text-slate-800"
                            >
                                Done
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
