"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { useSelector } from "react-redux";
import { Home, Package, Plus, ClipboardList, User } from "lucide-react";
import { getBusinessTypeMeta } from "@/lib/kanditheemu";

const BAR_HEIGHT = 64;
const CIRCLE_SIZE = 46;

const StoreSidebar = ({ storeInfo }) => {
    const pathname = usePathname();
    const biz = getBusinessTypeMeta(storeInfo?.businessType);
    const buyNowRequests = useSelector((state) => state.marketplace.buyNowRequests);
    const pendingOrdersCount = buyNowRequests.filter(
        (r) => r.storeId === storeInfo?.id && r.status === "NEW"
    ).length;

    const navLinks = [
        { name: "Overview", shortName: "Overview", href: "/store", Icon: Home },
        { name: "My Listings", shortName: "Listings", href: "/store/manage-product", Icon: Package },
        { name: "Post Item / Ad", shortName: "Post", href: "/store/add-product", Icon: Plus },
        {
            name: "Orders",
            shortName: "Orders",
            href: "/store/orders",
            Icon: ClipboardList,
            badge: pendingOrdersCount,
        },
        { name: "Seller Profile", shortName: "Profile", href: "/store/profile", Icon: User },
    ];

    const activeIndex = Math.max(
        0,
        navLinks.findIndex((link) => pathname === link.href)
    );
    const activeLink = navLinks[activeIndex] || navLinks[0];
    const ActiveIcon = activeLink.Icon;

    const barRef = useRef(null);
    const [barWidth, setBarWidth] = useState(390);

    useEffect(() => {
        const el = barRef.current;
        if (!el) return;
        const updateWidth = () => {
            const w = el.getBoundingClientRect().width;
            if (w > 0) setBarWidth(w);
        };
        updateWidth();
        const ro = new ResizeObserver(updateWidth);
        ro.observe(el);
        return () => ro.disconnect();
    }, []);

    const slotWidth = barWidth / navLinks.length;
    const activeCenterX = (activeIndex + 0.5) * slotWidth;

    // Smooth concave U-notch centered at x = barWidth inside a 2*barWidth SVG
    const notchCenter = barWidth;
    const topCurvePath = [
        `M 0 1`,
        `L ${notchCenter - 44} 1`,
        `C ${notchCenter - 32} 1, ${notchCenter - 28} 29, ${notchCenter} 29`,
        `C ${notchCenter + 28} 29, ${notchCenter + 32} 1, ${notchCenter + 44} 1`,
        `L ${barWidth * 2} 1`,
    ].join(" ");

    const fillPath = `${topCurvePath} L ${barWidth * 2} ${BAR_HEIGHT} L 0 ${BAR_HEIGHT} Z`;

    return (
        <>
            {/* Desktop Left Sidebar */}
            <aside className="hidden sm:block w-60 min-w-60 h-full border-r border-slate-200 bg-white shrink-0">
                <div className="flex flex-col gap-2 justify-center items-center pt-7 px-4 text-center mb-4">
                    <Image
                        className="w-14 h-14 rounded-xl object-contain bg-slate-50 p-1 border border-slate-200"
                        src={storeInfo?.logo || "/logo-website-256.png"}
                        alt={storeInfo?.name || "KandiStore Seller"}
                        width={60}
                        height={60}
                    />
                    <p dir="auto" className="text-sm font-semibold text-slate-900 line-clamp-1">
                        {storeInfo?.name}
                    </p>
                    <span className={`text-[10px] font-medium px-2 py-0.5 rounded ${biz.badgeClass}`}>
                        {biz.label}
                    </span>
                </div>

                <nav className="flex flex-col items-stretch gap-1 px-2">
                    {navLinks.map((link) => {
                        const active = pathname === link.href;
                        const hasBadge = Number(link.badge || 0) > 0;
                        const IconComp = link.Icon;
                        return (
                            <Link
                                key={link.href}
                                href={link.href}
                                className={`flex items-center gap-3 p-2.5 rounded-lg text-sm font-medium shrink-0 transition-colors duration-150 ${
                                    active
                                        ? "bg-emerald-50 text-emerald-700 font-semibold"
                                        : hasBadge
                                          ? "bg-amber-50 text-amber-900 border border-amber-200"
                                          : "text-slate-600 hover:bg-slate-50"
                                }`}
                            >
                                <IconComp
                                    size={18}
                                    strokeWidth={1.75}
                                    fill={active ? "currentColor" : "none"}
                                    fillOpacity={active ? 0.18 : 0}
                                    className="ml-1 shrink-0"
                                />
                                <span>{link.name}</span>
                                {hasBadge && (
                                    <span className="ml-auto inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-bold leading-none">
                                        <span className="size-1.5 rounded-full bg-white animate-pulse" />
                                        <span>{link.badge}</span>
                                    </span>
                                )}
                            </Link>
                        );
                    })}
                </nav>
            </aside>

            {/* Mobile Full-Width Docked Liquid-Notch Bottom Bar */}
            <div className="sm:hidden fixed bottom-0 left-0 right-0 z-40 select-none">
                <nav
                    ref={barRef}
                    aria-label="Seller Hub Navigation"
                    className="relative w-full h-[64px]"
                >
                    {/* Edge-to-edge Concave Notch SVG Surface + Hairline Top Border */}
                    <div className="absolute inset-0 liquid-nav-surface pointer-events-none">
                        <div className="w-full h-full overflow-hidden">
                            <svg
                                width={barWidth * 2}
                                height={BAR_HEIGHT}
                                viewBox={`0 0 ${barWidth * 2} ${BAR_HEIGHT}`}
                                className="block will-change-transform transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
                                style={{
                                    transform: `translate3d(${activeCenterX - barWidth}px, 0, 0)`,
                                }}
                            >
                                <path d={fillPath} className="liquid-nav-svg-fill" />
                                <path
                                    d={topCurvePath}
                                    fill="none"
                                    strokeWidth="1.25"
                                    className="liquid-nav-svg-stroke"
                                />
                            </svg>
                        </div>
                    </div>

                    {/* Floating Active Circular Badge in KandiStore Navy (#07215A / dark #1d4ed8) */}
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -top-[21px] left-0 z-20 will-change-transform transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
                        style={{
                            transform: `translate3d(${activeCenterX - CIRCLE_SIZE / 2}px, 0, 0)`,
                        }}
                    >
                        <div className="liquid-nav-circle relative size-[46px] rounded-full bg-emerald-700 text-white shadow-lg shadow-[#07215A]/25 flex items-center justify-center">
                            <ActiveIcon
                                key={activeLink.href}
                                size={21}
                                strokeWidth={2}
                                className="animate-[liquidIconPop_260ms_cubic-bezier(0.34,1.56,0.64,1)]"
                            />
                            {Number(activeLink.badge || 0) > 0 && (
                                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-500 text-white text-[9px] font-bold flex items-center justify-center leading-none shadow-xs">
                                    {activeLink.badge > 9 ? "9+" : activeLink.badge}
                                </span>
                            )}
                        </div>
                    </div>

                    {/* 5 Equal Columns with Aligned Bottom Labels */}
                    <div className="relative z-10 grid grid-cols-5 h-full">
                        {navLinks.map((link, idx) => {
                            const active = idx === activeIndex;
                            const hasBadge = Number(link.badge || 0) > 0;
                            const IconComp = link.Icon;

                            return (
                                <Link
                                    key={link.href}
                                    href={link.href}
                                    className="relative flex flex-col items-center justify-end pb-2 pt-2 active:scale-95 transition-transform duration-150"
                                >
                                    <span
                                        className={`relative mb-1 inline-flex items-center justify-center transition-all duration-200 ${
                                            active
                                                ? "opacity-0 scale-75 -translate-y-2 pointer-events-none"
                                                : hasBadge
                                                  ? "opacity-100 scale-95 text-amber-600"
                                                  : "opacity-100 scale-90 text-slate-400"
                                        }`}
                                    >
                                        <IconComp size={20} strokeWidth={1.75} />
                                        {hasBadge && !active && (
                                            <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-amber-500 text-white text-[9px] font-bold flex items-center justify-center leading-none">
                                                {link.badge > 9 ? "9+" : link.badge}
                                            </span>
                                        )}
                                    </span>

                                    <span
                                        className={`text-[11px] leading-none tracking-tight whitespace-nowrap transition-colors duration-200 ${
                                            active
                                                ? "liquid-nav-label-active font-bold text-emerald-700"
                                                : hasBadge
                                                  ? "font-semibold text-amber-700"
                                                  : "font-medium text-slate-400"
                                        }`}
                                    >
                                        {link.shortName}
                                    </span>
                                </Link>
                            );
                        })}
                    </div>
                </nav>

                {/* Seamless Safe-Area Bottom Fill for iPhone Home Indicator */}
                <div
                    className="liquid-nav-safe-fill w-full"
                    style={{ height: "env(safe-area-inset-bottom, 0px)" }}
                />
            </div>
        </>
    );
};

export default StoreSidebar;
