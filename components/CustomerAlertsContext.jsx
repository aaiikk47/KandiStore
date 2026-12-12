"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import toast from "react-hot-toast";
import { Share, PlusSquare, Smartphone, Bell, X, CheckCircle2 } from "lucide-react";
import { setStoreFollowerCount } from "@/lib/features/marketplace/marketplaceSlice";
import { trackEvent } from "@/lib/analytics";

const FOLLOWER_TOKEN_KEY = "kandistore_follower_token";
const FOLLOWED_CACHE_KEY = "kandistore_followed_stores";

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

function getOrCreateFollowerToken() {
    if (typeof window === "undefined") return "";
    let token = localStorage.getItem(FOLLOWER_TOKEN_KEY);
    if (token && /^[a-zA-Z0-9_-]{16,128}$/.test(token)) {
        return token;
    }
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
        token = crypto.randomUUID().replace(/-/g, "") + "_" + Date.now().toString(36);
    } else {
        token =
            "knd_" +
            Math.random().toString(36).slice(2) +
            Math.random().toString(36).slice(2) +
            Date.now().toString(36);
    }
    localStorage.setItem(FOLLOWER_TOKEN_KEY, token);
    return token;
}

const CustomerAlertsContext = createContext(null);

export function CustomerAlertsProvider({ children }) {
    const dispatch = useDispatch();
    const [followerToken, setFollowerToken] = useState("");
    const [followedStoreIds, setFollowedStoreIds] = useState([]);
    const [pushEnabled, setPushEnabled] = useState(false);
    const [notifyAllListings, setNotifyAllListings] = useState(false);
    const [busyStoreIds, setBusyStoreIds] = useState({});
    const [subscribing, setSubscribing] = useState(false);
    const [isIos, setIsIos] = useState(false);
    const [isStandalone, setIsStandalone] = useState(false);
    const [supportsPush, setSupportsPush] = useState(false);
    const [installModalOpen, setInstallModalOpen] = useState(false);
    const [canInstallPrompt, setCanInstallPrompt] = useState(false);
    const deferredPromptRef = useRef(null);

    const persistFollowedCache = useCallback((ids) => {
        try {
            localStorage.setItem(FOLLOWED_CACHE_KEY, JSON.stringify(ids));
        } catch {
            // Ignore storage quota issues
        }
    }, []);

    useEffect(() => {
        if (typeof window === "undefined") return;

        const ua = window.navigator.userAgent || "";
        const iosDetected =
            /iPad|iPhone|iPod/i.test(ua) ||
            (window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1);
        const standaloneDetected =
            window.matchMedia?.("(display-mode: standalone)")?.matches ||
            window.navigator.standalone === true;
        const pushSupported =
            "Notification" in window && "serviceWorker" in navigator && "PushManager" in window;

        setIsIos(iosDetected);
        setIsStandalone(standaloneDetected);
        setSupportsPush(pushSupported);

        // Listen for Android / Chromium install prompt
        const handleBeforeInstallPrompt = (e) => {
            e.preventDefault();
            deferredPromptRef.current = e;
            setCanInstallPrompt(true);
        };
        const handleAppInstalled = () => {
            deferredPromptRef.current = null;
            setCanInstallPrompt(false);
            setIsStandalone(true);
            toast.success("KandiStore added to your Home Screen!");
        };
        window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
        window.addEventListener("appinstalled", handleAppInstalled);

        // Hydrate cached follows immediately
        try {
            const cached = JSON.parse(localStorage.getItem(FOLLOWED_CACHE_KEY) || "[]");
            if (Array.isArray(cached)) setFollowedStoreIds(cached);
        } catch {
            // Ignore malformed cache
        }

        const token = getOrCreateFollowerToken();
        setFollowerToken(token);

        let cancelled = false;
        async function hydratePreferences() {
            let endpoint = "";
            if (pushSupported && Notification.permission === "granted") {
                try {
                    const reg = await navigator.serviceWorker.ready;
                    const existingSub = await reg.pushManager.getSubscription();
                    if (existingSub?.endpoint) {
                        endpoint = existingSub.endpoint;
                    }
                } catch {
                    // Ignore SW check errors
                }
            }

            try {
                const params = new URLSearchParams({ followerToken: token });
                if (endpoint) params.set("endpoint", endpoint);
                const res = await fetch(`/api/customer/preferences?${params.toString()}`);
                if (!res.ok || cancelled) return;
                const data = await res.json();
                if (cancelled || !data?.ok) return;

                const ids = Array.isArray(data.followedStoreIds) ? data.followedStoreIds : [];
                setFollowedStoreIds(ids);
                persistFollowedCache(ids);

                const activePush = Boolean(data.pushEnabled && endpoint);
                setPushEnabled(activePush);
                setNotifyAllListings(activePush ? Boolean(data.notifyAllListings) : false);
            } catch {
                // Keep offline fallback
            }
        }

        hydratePreferences();

        return () => {
            cancelled = true;
            window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
            window.removeEventListener("appinstalled", handleAppInstalled);
        };
    }, [persistFollowedCache]);

    const isFollowing = useCallback(
        (storeId) => Boolean(storeId && followedStoreIds.includes(storeId)),
        [followedStoreIds]
    );

    const toggleFollowStore = useCallback(
        async (storeId, storeName) => {
            if (!storeId) return false;
            const token = followerToken || getOrCreateFollowerToken();
            if (!followerToken) setFollowerToken(token);

            const currentlyFollowing = followedStoreIds.includes(storeId);
            const nextFollowing = !currentlyFollowing;

            setBusyStoreIds((prev) => ({ ...prev, [storeId]: true }));
            const optimisticIds = nextFollowing
                ? [...new Set([...followedStoreIds, storeId])]
                : followedStoreIds.filter((id) => id !== storeId);
            setFollowedStoreIds(optimisticIds);
            persistFollowedCache(optimisticIds);

            try {
                const res = await fetch("/api/customer/follow", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        storeId,
                        followerToken: token,
                        action: nextFollowing ? "follow" : "unfollow",
                    }),
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok || !data?.ok) {
                    throw new Error(data?.error || "Could not update follow status.");
                }

                if (typeof data.followerCount === "number") {
                    dispatch(
                        setStoreFollowerCount({ storeId, followerCount: data.followerCount })
                    );
                }

                if (nextFollowing) {
                    trackEvent("store_follow", {
                        storeId,
                        meta: { action: "follow" },
                    });
                    toast.success(
                        pushEnabled
                            ? `Following ${storeName || "seller"} — you'll get notified on new listings!`
                            : `Following ${storeName || "seller"}! Tap the bell to get mobile alerts.`
                    );
                } else {
                    trackEvent("store_follow", {
                        storeId,
                        meta: { action: "unfollow" },
                    });
                    toast.success(`Unfollowed ${storeName || "seller"}.`);
                }
                return nextFollowing;
            } catch (err) {
                // Revert optimistic update
                setFollowedStoreIds(followedStoreIds);
                persistFollowedCache(followedStoreIds);
                toast.error(err?.message || "Could not update follow status.");
                return currentlyFollowing;
            } finally {
                setBusyStoreIds((prev) => ({ ...prev, [storeId]: false }));
            }
        },
        [dispatch, followedStoreIds, followerToken, persistFollowedCache, pushEnabled]
    );

    const enableNotifications = useCallback(
        async ({ notifyAllListings: desiredNotifyAll, followStoreId, storeName } = {}) => {
            const token = followerToken || getOrCreateFollowerToken();
            if (!followerToken) setFollowerToken(token);

            // If on iOS Safari outside standalone Home Screen app, push isn't available yet
            if (!supportsPush) {
                if (followStoreId && !followedStoreIds.includes(followStoreId)) {
                    await toggleFollowStore(followStoreId, storeName);
                }
                setInstallModalOpen(true);
                return false;
            }

            const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
            if (!vapidKey) {
                toast.error("Push notifications are not configured yet.");
                return false;
            }

            setSubscribing(true);
            try {
                const permission = await Notification.requestPermission();
                if (permission !== "granted") {
                    toast.error(
                        "Notifications are blocked in your browser. Allow notifications in site settings to get alerts."
                    );
                    return false;
                }

                const registration = await navigator.serviceWorker.ready;
                let subscription = await registration.pushManager.getSubscription();
                if (!subscription) {
                    subscription = await registration.pushManager.subscribe({
                        userVisibleOnly: true,
                        applicationServerKey: urlBase64ToUint8Array(vapidKey),
                    });
                }

                const payload = {
                    followerToken: token,
                    subscription: subscription.toJSON(),
                    ...(typeof desiredNotifyAll === "boolean"
                        ? { notifyAllListings: desiredNotifyAll }
                        : {}),
                    ...(followStoreId ? { followStoreId } : {}),
                };

                const res = await fetch("/api/customer/push", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload),
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok || !data?.ok) {
                    toast.error(data?.error || "Could not enable notifications.");
                    return false;
                }

                setPushEnabled(true);
                setNotifyAllListings(Boolean(data.notifyAllListings));
                trackEvent("push_enable", {
                    storeId: followStoreId || null,
                    meta: { role: "customer" },
                });

                if (data.followedStoreId) {
                    setFollowedStoreIds((prev) => {
                        const next = prev.includes(data.followedStoreId)
                            ? prev
                            : [...prev, data.followedStoreId];
                        persistFollowedCache(next);
                        return next;
                    });
                    if (typeof data.followerCount === "number") {
                        dispatch(
                            setStoreFollowerCount({
                                storeId: data.followedStoreId,
                                followerCount: data.followerCount,
                            })
                        );
                    }
                }

                if (followStoreId) {
                    toast.success(
                        `Alerts enabled for ${storeName || "this seller"}! You'll be notified when they post.`
                    );
                } else if (data.notifyAllListings) {
                    toast.success("Notifications enabled for all new listings on KandiStore!");
                } else {
                    toast.success("Mobile notifications enabled for sellers you follow!");
                }
                return true;
            } catch {
                if (isIos && !isStandalone) {
                    setInstallModalOpen(true);
                } else {
                    toast.error("Could not enable notifications on this browser.");
                }
                return false;
            } finally {
                setSubscribing(false);
            }
        },
        [
            dispatch,
            followedStoreIds,
            followerToken,
            isIos,
            isStandalone,
            persistFollowedCache,
            supportsPush,
            toggleFollowStore,
        ]
    );

    const toggleAllListingsAlerts = useCallback(async () => {
        if (!pushEnabled) {
            return enableNotifications({ notifyAllListings: true });
        }

        const token = followerToken || getOrCreateFollowerToken();
        const nextValue = !notifyAllListings;
        setSubscribing(true);
        try {
            let endpoint = "";
            if ("serviceWorker" in navigator) {
                const reg = await navigator.serviceWorker.ready;
                const sub = await reg.pushManager.getSubscription();
                endpoint = sub?.endpoint || "";
            }
            const res = await fetch("/api/customer/push", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    followerToken: token,
                    endpoint,
                    notifyAllListings: nextValue,
                }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok || !data?.ok) {
                toast.error(data?.error || "Could not update alert preference.");
                return false;
            }
            setNotifyAllListings(nextValue);
            toast.success(
                nextValue
                    ? "All new listings alerts turned ON!"
                    : "All new listings alerts paused. You'll still get alerts for sellers you follow."
            );
            return true;
        } catch {
            toast.error("Could not update alert preference.");
            return false;
        } finally {
            setSubscribing(false);
        }
    }, [enableNotifications, followerToken, notifyAllListings, pushEnabled]);

    const disableNotifications = useCallback(async () => {
        const token = followerToken || getOrCreateFollowerToken();
        setSubscribing(true);
        try {
            let endpoint = "";
            if (typeof window !== "undefined" && "serviceWorker" in navigator) {
                const reg = await navigator.serviceWorker.ready;
                const sub = await reg.pushManager.getSubscription();
                if (sub) {
                    endpoint = sub.endpoint;
                    await sub.unsubscribe().catch(() => {});
                }
            }
            await fetch("/api/customer/push", {
                method: "DELETE",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ followerToken: token, endpoint }),
            });
            setPushEnabled(false);
            setNotifyAllListings(false);
            toast.success("Mobile notifications turned off.");
            return true;
        } catch {
            toast.error("Could not disable notifications.");
            return false;
        } finally {
            setSubscribing(false);
        }
    }, [followerToken]);

    const triggerInstallPrompt = useCallback(async () => {
        if (deferredPromptRef.current) {
            try {
                deferredPromptRef.current.prompt();
                const { outcome } = await deferredPromptRef.current.userChoice;
                if (outcome === "accepted") {
                    deferredPromptRef.current = null;
                    setCanInstallPrompt(false);
                }
                return;
            } catch {
                // Fall back to instructions modal
            }
        }
        setInstallModalOpen(true);
    }, []);

    const value = useMemo(
        () => ({
            followerToken,
            followedStoreIds,
            pushEnabled,
            notifyAllListings,
            busyStoreIds,
            subscribing,
            isIos,
            isStandalone,
            supportsPush,
            canInstallPrompt,
            isFollowing,
            toggleFollowStore,
            enableNotifications,
            toggleAllListingsAlerts,
            disableNotifications,
            triggerInstallPrompt,
            openInstallGuide: () => setInstallModalOpen(true),
            closeInstallGuide: () => setInstallModalOpen(false),
        }),
        [
            followerToken,
            followedStoreIds,
            pushEnabled,
            notifyAllListings,
            busyStoreIds,
            subscribing,
            isIos,
            isStandalone,
            supportsPush,
            canInstallPrompt,
            isFollowing,
            toggleFollowStore,
            enableNotifications,
            toggleAllListingsAlerts,
            disableNotifications,
            triggerInstallPrompt,
        ]
    );

    return (
        <CustomerAlertsContext.Provider value={value}>
            {children}

            {/* Add to Home Screen Guide Modal */}
            {installModalOpen && (
                <div
                    onClick={() => setInstallModalOpen(false)}
                    className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 shadow-xl space-y-4"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-2.5">
                                <div className="size-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
                                    <Smartphone className="size-5" />
                                </div>
                                <div>
                                    <h3 className="text-base font-bold text-slate-950">
                                        Add KandiStore to Home Screen
                                    </h3>
                                    <p className="text-xs text-slate-500">
                                        Required on iPhone for instant mobile notifications
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setInstallModalOpen(false)}
                                aria-label="Close"
                                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                            >
                                <X className="size-4" />
                            </button>
                        </div>

                        {isStandalone ? (
                            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2.5 text-sm text-emerald-900">
                                <CheckCircle2 className="size-5 text-emerald-700 shrink-0" />
                                <span>
                                    KandiStore is already open from your Home Screen! You can enable
                                    notifications right away.
                                </span>
                            </div>
                        ) : (
                            <ol className="space-y-3 text-sm text-slate-700">
                                <li className="flex items-start gap-3 p-3 rounded-xl bg-[#F6F9FF] border border-slate-200/80">
                                    <span className="size-6 rounded-full bg-emerald-700 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                                        1
                                    </span>
                                    <div>
                                        <p className="font-semibold text-slate-950 flex items-center gap-1.5">
                                            <span>
                                                {isIos
                                                    ? "Tap the Share button in Safari"
                                                    : "Open your browser menu (⋮)"}
                                            </span>
                                            {isIos && <Share className="size-3.5 text-emerald-700" />}
                                        </p>
                                        <p className="text-xs text-slate-500 mt-0.5">
                                            {isIos
                                                ? "Find the square with an up arrow at the bottom of Safari."
                                                : "Tap the three dots at the top-right corner of Chrome."}
                                        </p>
                                    </div>
                                </li>
                                <li className="flex items-start gap-3 p-3 rounded-xl bg-[#F6F9FF] border border-slate-200/80">
                                    <span className="size-6 rounded-full bg-emerald-700 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                                        2
                                    </span>
                                    <div>
                                        <p className="font-semibold text-slate-950 flex items-center gap-1.5">
                                            <span>Tap &ldquo;Add to Home Screen&rdquo;</span>
                                            <PlusSquare className="size-3.5 text-emerald-700" />
                                        </p>
                                        <p className="text-xs text-slate-500 mt-0.5">
                                            Confirm by tapping <strong>Add</strong> — KandiStore will
                                            appear like a regular app on your phone.
                                        </p>
                                    </div>
                                </li>
                                <li className="flex items-start gap-3 p-3 rounded-xl bg-[#F6F9FF] border border-slate-200/80">
                                    <span className="size-6 rounded-full bg-emerald-700 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                                        3
                                    </span>
                                    <div>
                                        <p className="font-semibold text-slate-950 flex items-center gap-1.5">
                                            <span>Open KandiStore &amp; tap the Bell</span>
                                            <Bell className="size-3.5 text-emerald-700" />
                                        </p>
                                        <p className="text-xs text-slate-500 mt-0.5">
                                            No login needed. Get instant alerts for all new listings
                                            or only the sellers you follow.
                                        </p>
                                    </div>
                                </li>
                            </ol>
                        )}

                        <button
                            type="button"
                            onClick={() => setInstallModalOpen(false)}
                            className="w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors"
                        >
                            Got it
                        </button>
                    </div>
                </div>
            )}
        </CustomerAlertsContext.Provider>
    );
}

export function useCustomerAlerts() {
    const ctx = useContext(CustomerAlertsContext);
    if (!ctx) {
        throw new Error("useCustomerAlerts must be used inside CustomerAlertsProvider");
    }
    return ctx;
}
