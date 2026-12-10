"use client";

import Link from "next/link";
import AppIcon from "@/components/AppIcon";
import ThemeToggle from "@/components/ThemeToggle";

const StoreNavbar = ({ storeInfo }) => {
    return (
        <div className="flex items-center justify-between px-4 sm:px-8 py-3 border-b border-slate-200 bg-white shrink-0">
            <Link href="/" className="flex items-center gap-2.5">
                <img
                    src="/logo-website-256.png"
                    alt="KandiStore"
                    width={34}
                    height={34}
                    className="size-8.5 object-contain shrink-0"
                />
                <div className="leading-tight">
                    <p className="text-base font-bold text-slate-950">
                        Kandi<span className="text-emerald-600">Store</span>
                    </p>
                    <p className="text-[11px] text-emerald-700 font-medium -mt-0.5">
                        Seller Dashboard
                    </p>
                </div>
            </Link>

            <div className="flex items-center gap-2 sm:gap-3">
                <ThemeToggle />
                {storeInfo?.username && (
                    <Link
                        href={`/shop/${storeInfo.username}`}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-emerald-700 px-2.5 sm:px-3 py-1.5 rounded-lg bg-slate-100"
                    >
                        <span className="hidden xs:inline sm:inline">Profile</span>
                        <AppIcon name="external-link" size={13} color="slate" />
                    </Link>
                )}
                <Link
                    href="/store/add-product"
                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold bg-emerald-700 hover:bg-emerald-800 active:scale-[0.98] text-white px-3 sm:px-3.5 py-2 rounded-lg transition-transform duration-150"
                >
                    <AppIcon name="plus" size={15} color="white" />
                    <span>Post</span>
                </Link>
            </div>
        </div>
    );
};

export default StoreNavbar;
