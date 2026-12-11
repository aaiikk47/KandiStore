"use client";

import React from "react";
import Link from "next/link";
import AppIcon from "./AppIcon";

export default function Banner() {
    const [isOpen, setIsOpen] = React.useState(true);
    const [isStandalone, setIsStandalone] = React.useState(false);

    React.useEffect(() => {
        if (typeof window === "undefined") return;
        const standalone =
            window.matchMedia?.("(display-mode: standalone)")?.matches ||
            window.navigator.standalone === true;
        if (standalone) {
            setIsStandalone(true);
        }
    }, []);

    if (!isOpen || isStandalone) return null;

    const handleBannerClick = (e) => {
        if (typeof window !== "undefined" && window.location.pathname === "/") {
            const el = document.getElementById("get-notified");
            if (el) {
                e.preventDefault();
                el.scrollIntoView({ behavior: "smooth", block: "start" });
            }
        }
    };

    return (
        <div className="w-full px-4 py-2 text-xs font-medium text-slate-100 bg-slate-950 border-b border-slate-800">
            <div className="flex items-center justify-between max-w-7xl mx-auto gap-2">
                <Link
                    href="/#get-notified"
                    onClick={handleBannerClick}
                    className="flex items-center gap-2 min-w-0 flex-1 hover:text-white transition-colors"
                >
                    <AppIcon name="bell" size={14} color="white" />
                    <p className="truncate">
                        <span className="sm:hidden">KandiStore — Add to Home Screen</span>
                        <span className="hidden sm:inline">
                            KandiStore: Buy &amp; Sell — Add to Home Screen for instant order alerts.
                        </span>
                    </p>
                </Link>
                <div className="flex items-center gap-3 shrink-0">
                    <Link
                        href="/create-store"
                        className="font-semibold text-slate-950 bg-white px-3 py-1 rounded-md text-xs hover:bg-slate-100 active:scale-[0.97] transition-transform duration-150 hidden sm:inline-block"
                    >
                        Start Selling Free
                    </Link>
                    <button
                        onClick={() => setIsOpen(false)}
                        type="button"
                        aria-label="Dismiss banner"
                        className="text-slate-400 hover:text-white p-1 rounded transition-colors duration-150"
                    >
                        <AppIcon name="close" size={14} color="white" />
                    </button>
                </div>
            </div>
        </div>
    );
}
