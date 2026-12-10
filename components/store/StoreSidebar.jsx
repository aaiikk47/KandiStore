"use client";

import { usePathname } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { getBusinessTypeMeta } from "@/lib/kanditheemu";
import AppIcon from "@/components/AppIcon";

const StoreSidebar = ({ storeInfo }) => {
    const pathname = usePathname();
    const biz = getBusinessTypeMeta(storeInfo?.businessType);

    const sidebarLinks = [
        { name: "Overview", shortName: "Overview", href: "/store", icon: "home" },
        { name: "Post Item / Ad", shortName: "Post", href: "/store/add-product", icon: "plus" },
        { name: "My Listings", shortName: "Listings", href: "/store/manage-product", icon: "box" },
        { name: "Buy Now Orders", shortName: "Orders", href: "/store/orders", icon: "list" },
        { name: "New Seller Profile", shortName: "Profile", href: "/create-store", icon: "user" },
    ];

    return (
        <aside className="w-full sm:w-60 sm:min-w-60 sm:h-full border-b sm:border-b-0 sm:border-r border-slate-200 bg-white shrink-0">
            <div className="hidden sm:flex flex-col gap-2 justify-center items-center pt-7 px-4 text-center mb-4">
                {storeInfo?.logo && (
                    <Image
                        className="w-14 h-14 rounded-xl object-cover border border-slate-200"
                        src={storeInfo.logo}
                        alt={storeInfo.name}
                        width={60}
                        height={60}
                    />
                )}
                <p dir="auto" className="text-sm font-semibold text-slate-900 line-clamp-1">
                    {storeInfo?.name}
                </p>
                <span className={`text-[10px] font-medium px-2 py-0.5 rounded ${biz.badgeClass}`}>
                    {biz.label}
                </span>
            </div>

            <nav className="flex sm:flex-col items-center sm:items-stretch gap-1 overflow-x-auto no-scrollbar px-3 py-2 sm:px-2 sm:py-0">
                {sidebarLinks.map((link) => {
                    const active = pathname === link.href;
                    return (
                        <Link
                            key={link.href}
                            href={link.href}
                            className={`flex items-center gap-2 sm:gap-3 px-3 py-2 sm:p-2.5 rounded-lg text-xs sm:text-sm font-medium shrink-0 transition-colors duration-150 ${
                                active
                                    ? "bg-emerald-50 text-emerald-900"
                                    : "text-slate-600 hover:bg-slate-50"
                            }`}
                        >
                            <AppIcon
                                name={link.icon}
                                size={16}
                                color={active ? "emeraldDark" : "slate"}
                                className="sm:ml-1"
                            />
                            <span className="sm:hidden">{link.shortName}</span>
                            <span className="hidden sm:inline">{link.name}</span>
                        </Link>
                    );
                })}
            </nav>
        </aside>
    );
};

export default StoreSidebar;
