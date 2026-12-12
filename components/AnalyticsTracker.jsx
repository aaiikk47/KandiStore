"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { trackEvent } from "@/lib/analytics";

export default function AnalyticsTracker() {
    const pathname = usePathname();
    const lastPathRef = useRef(null);

    useEffect(() => {
        if (!pathname) return;
        if (pathname.startsWith("/admin") || pathname.startsWith("/store")) return;
        if (lastPathRef.current === pathname) return;
        lastPathRef.current = pathname;

        trackEvent("page_view", { path: pathname });
    }, [pathname]);

    useEffect(() => {
        if (typeof window === "undefined") return;
        const onInstalled = () => {
            const ua = window.navigator.userAgent || "";
            const platform = /iPhone|iPad|iPod/i.test(ua)
                ? "ios"
                : /Android/i.test(ua)
                  ? "android"
                  : "desktop";
            trackEvent("pwa_install", { meta: { platform } });
        };
        window.addEventListener("appinstalled", onInstalled);
        return () => window.removeEventListener("appinstalled", onInstalled);
    }, []);

    return null;
}
