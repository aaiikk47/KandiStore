"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useSelector } from "react-redux";

const PWA_BOOT_KEY = "kandistore_pwa_booted";

export default function PwaRegister() {
    const pathname = usePathname();
    const router = useRouter();
    const authUser = useSelector((state) => state.marketplace.authUser);
    const currentSellerStoreId = useSelector((state) => state.marketplace.currentSellerStoreId);
    const stores = useSelector((state) => state.marketplace.stores);

    useEffect(() => {
        if (typeof window !== "undefined" && "serviceWorker" in navigator) {
            navigator.serviceWorker.register("/sw.js").catch(() => {
                // Silent fail in unsupported dev environments
            });
        }
    }, []);

    useEffect(() => {
        if (typeof window === "undefined") return;
        if (pathname !== "/") {
            sessionStorage.setItem(PWA_BOOT_KEY, "1");
            return;
        }

        const isStandalone =
            window.matchMedia?.("(display-mode: standalone)")?.matches ||
            window.navigator.standalone === true;
        const params = new URLSearchParams(window.location.search);
        const isPwaStart = params.get("source") === "pwa";

        if (!isStandalone && !isPwaStart) return;

        const alreadyBooted = sessionStorage.getItem(PWA_BOOT_KEY) === "1";
        if (alreadyBooted && !isPwaStart) return;

        const hasSellerProfile = Boolean(
            authUser &&
                (currentSellerStoreId || stores.some((s) => s.userId === authUser.id))
        );

        if (hasSellerProfile) {
            sessionStorage.setItem(PWA_BOOT_KEY, "1");
            router.replace("/store");
        }
    }, [pathname, authUser, currentSellerStoreId, stores, router]);

    return null;
}
