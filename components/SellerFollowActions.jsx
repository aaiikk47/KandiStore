"use client";

import toast from "react-hot-toast";
import { Bell, BellRing, UserPlus, UserCheck } from "lucide-react";
import { useCustomerAlerts } from "@/components/CustomerAlertsContext";

export default function SellerFollowActions({ store, compact = false }) {
    const {
        pushEnabled,
        notifyAllListings,
        busyStoreIds,
        subscribing,
        isFollowing,
        toggleFollowStore,
        enableNotifications,
    } = useCustomerAlerts();

    if (!store?.id) return null;

    const following = isFollowing(store.id);
    const busy = Boolean(busyStoreIds[store.id]);
    const alertsActiveForSeller = pushEnabled && (following || notifyAllListings);

    const handleRingerClick = async () => {
        if (alertsActiveForSeller) {
            toast.success(
                `Alerts are ON for ${store.name}! You'll be notified when they publish a new listing.`
            );
            return;
        }
        await enableNotifications({
            followStoreId: store.id,
            storeName: store.name,
        });
    };

    const btnPadding = compact ? "px-3 py-1.5 text-xs" : "px-4 py-2 text-xs sm:text-sm";
    const bellPadding = compact ? "p-1.5" : "px-3 py-2 text-xs sm:text-sm";

    return (
        <div className="inline-flex items-center gap-2">
            <button
                type="button"
                disabled={busy}
                onClick={() => toggleFollowStore(store.id, store.name)}
                className={`${btnPadding} rounded-lg font-semibold inline-flex items-center gap-1.5 active:scale-[0.98] transition-all duration-150 disabled:opacity-60 ${
                    following
                        ? "bg-emerald-50 border border-emerald-300 text-emerald-800 hover:bg-emerald-100"
                        : "bg-emerald-700 hover:bg-emerald-800 text-white"
                }`}
            >
                {following ? (
                    <>
                        <UserCheck className="size-3.5 shrink-0" />
                        <span>Following</span>
                    </>
                ) : (
                    <>
                        <UserPlus className="size-3.5 shrink-0" />
                        <span>Follow</span>
                    </>
                )}
            </button>

            <button
                type="button"
                disabled={subscribing || busy}
                onClick={handleRingerClick}
                title={
                    alertsActiveForSeller
                        ? `Notifications ON for ${store.name}`
                        : `Get notified when ${store.name} publishes a new listing`
                }
                aria-label={
                    alertsActiveForSeller
                        ? `Notifications enabled for ${store.name}`
                        : `Enable notifications for ${store.name}`
                }
                className={`${bellPadding} rounded-lg font-semibold inline-flex items-center justify-center gap-1.5 border active:scale-[0.98] transition-all duration-150 disabled:opacity-60 ${
                    alertsActiveForSeller
                        ? "bg-emerald-50 border-emerald-300 text-emerald-700 hover:bg-emerald-100"
                        : "bg-white border-slate-300 text-slate-800 hover:bg-slate-50"
                }`}
            >
                {alertsActiveForSeller ? (
                    <BellRing className="size-4 shrink-0" />
                ) : (
                    <Bell className="size-4 shrink-0" />
                )}
                {!compact && (
                    <span>{alertsActiveForSeller ? "Alerts ON" : "Notify Me"}</span>
                )}
            </button>
        </div>
    );
}
