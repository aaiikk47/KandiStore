"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import AppIcon from "@/components/AppIcon";

const AdminSidebar = () => {
    const pathname = usePathname();

    const sidebarLinks = [
        { name: "Overview", href: "/admin", icon: "dashboard" },
        { name: "All Sellers", href: "/admin/stores", icon: "shop" },
        { name: "Master Admins", href: "/admin/admins", icon: "shield" },
    ];

    return (
        <aside className="w-full sm:w-60 sm:min-w-60 sm:h-full border-b sm:border-b-0 sm:border-r border-slate-200 bg-white shrink-0">
            <div className="hidden sm:flex flex-col gap-1.5 justify-center items-center pt-7 px-4 text-center mb-4">
                <img
                    src="/logo-website-256.png"
                    alt="KandiStore"
                    width={48}
                    height={48}
                    className="size-12 object-contain"
                />
                <p className="text-sm font-semibold text-slate-900">Master Admin</p>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200">
                    KandiStore Moderation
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
                                    ? "bg-slate-950 text-white"
                                    : "text-slate-600 hover:bg-slate-50"
                            }`}
                        >
                            <AppIcon
                                name={link.icon}
                                size={16}
                                color={active ? "white" : "slate"}
                                className="sm:ml-1"
                            />
                            <span>{link.name}</span>
                        </Link>
                    );
                })}
            </nav>
        </aside>
    );
};

export default AdminSidebar;
