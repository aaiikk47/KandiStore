"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";
import AppIcon from "@/components/AppIcon";
import SellerReviews from "@/components/SellerReviews";
import StoreInsightsCard from "@/components/store/StoreInsightsCard";
import { buildViberDeepLink, formatPriceMVR } from "@/lib/kanditheemu";
import { trackEvent } from "@/lib/analytics";

function urlBase64ToUint8Array(base64String) {
    const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
        outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
}

export default function Dashboard() {
    const stores = useSelector((state) => state.marketplace.stores);
    const currentSellerStoreId = useSelector((state) => state.marketplace.currentSellerStoreId);
    const authUser = useSelector((state) => state.marketplace.authUser);
    const products = useSelector((state) => state.product.list);
    const buyNowRequests = useSelector((state) => state.marketplace.buyNowRequests);

    const store = stores.find(
        (s) => s.id === currentSellerStoreId || (authUser && s.userId === authUser.id)
    );
    const myProducts = products.filter((p) => p.storeId === store?.id);
    const activeListings = myProducts.filter((p) => p.inStock).length;
    const soldOutListings = myProducts.filter((p) => !p.inStock).length;
    const myRequests = buyNowRequests.filter((r) => r.storeId === store?.id);
    const newRequestsCount = myRequests.filter((r) => r.status === "NEW").length;

    const [isPushEnabled, setIsPushEnabled] = useState(false);
    const [subscribing, setSubscribing] = useState(false);

    useEffect(() => {
        let mounted = true;
        const checkPushStatus = async () => {
            if (typeof window === "undefined" || !("Notification" in window)) return;
            if (Notification.permission !== "granted") return;
            if (!("serviceWorker" in navigator)) return;
            try {
                const registration = await navigator.serviceWorker.ready;
                const subscription = await registration.pushManager.getSubscription();
                if (mounted && subscription) {
                    setIsPushEnabled(true);
                }
            } catch {
                // Ignore service worker check errors
            }
        };
        checkPushStatus();
        return () => {
            mounted = false;
        };
    }, []);

    const enablePushNotifications = async () => {
        if (
            typeof window === "undefined" ||
            !("Notification" in window) ||
            !("serviceWorker" in navigator)
        ) {
            toast.error("Add KandiStore to your Home Screen to enable mobile push alerts.");
            return;
        }
        const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
        if (!vapidKey || !store?.id) {
            toast.error("Push configuration is not ready yet.");
            return;
        }

        setSubscribing(true);
        try {
            const permission = await Notification.requestPermission();
            if (permission !== "granted") {
                toast.error("Notification permission was not granted.");
                return;
            }

            const registration = await navigator.serviceWorker.ready;
            let subscription = await registration.pushManager.getSubscription();
            if (!subscription) {
                subscription = await registration.pushManager.subscribe({
                    userVisibleOnly: true,
                    applicationServerKey: urlBase64ToUint8Array(vapidKey),
                });
            }

            const res = await fetch("/api/push/subscribe", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    storeId: store.id,
                    subscription: subscription.toJSON(),
                }),
            });

            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                toast.error(err.error || "Could not save push subscription.");
                return;
            }

            setIsPushEnabled(true);
            trackEvent("push_enable", {
                storeId: store.id,
                meta: { role: "seller" },
            });
            toast.success("Mobile push notifications enabled! You'll get alerts on new orders.");
        } catch {
            toast.error("Could not enable push notifications on this browser.");
        } finally {
            setSubscribing(false);
        }
    };

    const myTotalListingsEver = Math.max(
        Number(store?.totalListingsEver || 0),
        myProducts.length
    );

    const cards = [
        { title: "Active Listings", value: activeListings, icon: "box", color: "emerald" },
        { title: "Sold Out / Closed", value: soldOutListings, icon: "out-of-stock", color: "rose" },
        { title: "New Orders", value: newRequestsCount, icon: "shopping-bag", color: "amber", highlight: newRequestsCount > 0 },
        { title: "My Total Listings", value: myTotalListingsEver, icon: "list", color: "blue" },
    ];

    return (
        <div className="max-w-5xl space-y-6 pb-16">
            <div>
                <h1 dir="auto" className="text-2xl font-bold tracking-tight text-slate-950">
                    Welcome, {store?.name}
                </h1>
                <p className="text-sm text-slate-500 mt-0.5">
                    Manage your listings, mark items sold out, and reply to orders.
                </p>
            </div>

            {/* PWA Push Notification Alert Card — auto-hides once enabled */}
            {!isPushEnabled && (
                <div className="bg-slate-950 text-white rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                        <div className="p-2 rounded-lg bg-white/10 shrink-0">
                            <AppIcon name="bell" size={20} color="white" />
                        </div>
                        <div>
                            <p className="font-semibold text-sm">Get Instant Mobile Order Alerts</p>
                            <p className="text-xs text-slate-300 mt-0.5">
                                Add KandiStore to your phone&apos;s Home Screen and enable
                                notifications so you never miss an order.
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        disabled={subscribing}
                        onClick={enablePushNotifications}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white text-sm font-semibold transition-transform duration-150 shrink-0 disabled:opacity-60"
                    >
                        <AppIcon name="bell" size={16} color="white" />
                        <span>{subscribing ? "Enabling..." : "Enable Notifications"}</span>
                    </button>
                </div>
            )}

            {/* Summary Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {cards.map((card) => (
                    <div
                        key={card.title}
                        className={`rounded-xl p-4 flex items-center justify-between border ${
                            card.highlight
                                ? "bg-amber-50 border-amber-300"
                                : "bg-white border-slate-200"
                        }`}
                    >
                        <div>
                            <p className="text-xs text-slate-500 flex items-center gap-1.5">
                                <span>{card.title}</span>
                                {card.highlight && (
                                    <span className="size-2 rounded-full bg-amber-500 animate-pulse" />
                                )}
                            </p>
                            <p className="text-2xl font-bold text-slate-950 mt-1">{card.value}</p>
                        </div>
                        <div className="size-10 rounded-lg bg-slate-50 border border-slate-200/80 flex items-center justify-center">
                            <AppIcon name={card.icon} size={20} color={card.color} />
                        </div>
                    </div>
                ))}
            </div>

            {/* Seller Weekly/Monthly Insights */}
            {store?.id && <StoreInsightsCard storeId={store.id} />}

            {/* Recent Buy Now Requests */}
            <div className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="font-semibold text-slate-950">Recent Orders</h2>
                    <Link
                        href="/store/orders"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
                    >
                        <span>View all</span>
                        <AppIcon name="arrow-right" size={13} color="emerald" />
                    </Link>
                </div>

                {myRequests.length === 0 ? (
                    <p className="text-sm text-slate-500 py-6 text-center">
                        No requests yet. Share your listings on Viber!
                    </p>
                ) : (
                    <div className="space-y-3">
                        {myRequests.slice(0, 4).map((req) => (
                            <div
                                key={req.id}
                                className="p-3.5 rounded-xl bg-[#FAFAF9] border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                            >
                                <div>
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-slate-950 text-white">
                                            {req.itemCode}
                                        </span>
                                        <span className="text-sm font-semibold text-slate-900">
                                            {req.buyerName}
                                        </span>
                                        <span className="text-xs text-slate-500">{req.buyerMobile}</span>
                                        {req.wantsDelivery && (
                                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                                                Wants Delivery
                                            </span>
                                        )}
                                    </div>
                                    <p dir="auto" className="text-xs text-slate-600 mt-1">
                                        {req.productName} — {formatPriceMVR(req.price)}
                                    </p>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                    <a
                                        href={`tel:${req.buyerMobile}`}
                                        className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-50 flex items-center gap-1.5"
                                    >
                                        <AppIcon name="phone" size={13} color="ink" />
                                        <span>Call</span>
                                    </a>
                                    <a
                                        href={buildViberDeepLink(req.buyerMobile)}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="px-3 py-1.5 rounded-lg bg-purple-700 text-white text-xs font-semibold hover:bg-purple-800 flex items-center gap-1.5"
                                    >
                                        <AppIcon name="chat" size={13} color="white" />
                                        <span>Viber</span>
                                    </a>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Customer Reviews Management */}
            {store?.id && (
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                    <SellerReviews
                        storeId={store.id}
                        storeName={store.name}
                        storeUserId={store.userId}
                        manageOnly
                    />
                </div>
            )}
        </div>
    );
}
