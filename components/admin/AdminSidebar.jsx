"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { LayoutDashboard, BarChart3, Store, ShieldCheck } from "lucide-react";

const BAR_HEIGHT = 64;
const CIRCLE_SIZE = 46;

const AdminSidebar = () => {
    const pathname = usePathname();

    const sidebarLinks = [
        { name: "Overview", shortName: "Overview", href: "/admin", Icon: LayoutDashboard },
        { name: "Analytics", shortName: "Analytics", href: "/admin/analytics", Icon: BarChart3 },
        { name: "All Sellers", shortName: "All Sellers", href: "/admin/stores", Icon: Store },
        { name: "Master Admins", shortName: "Admins", href: "/admin/admins", Icon: ShieldCheck },
    ];

    const activeIndex = Math.max(
        0,
        sidebarLinks.findIndex((link) => pathname === link.href)
    );
    const activeLink = sidebarLinks[activeIndex] || sidebarLinks[0];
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

    const slotWidth = barWidth / sidebarLinks.length;
    const activeCenterX = (activeIndex + 0.5) * slotWidth;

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
                <div className="flex flex-col gap-1.5 justify-center items-center pt-7 px-4 text-center mb-4">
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

                <nav className="flex flex-col items-stretch gap-1 px-2">
                    {sidebarLinks.map((link) => {
                        const active = pathname === link.href;
                        const IconComp = link.Icon;
                        return (
                            <Link
                                key={link.href}
                                href={link.href}
                                className={`flex items-center gap-3 p-2.5 rounded-lg text-sm font-medium shrink-0 transition-colors duration-150 ${
                                    active
                                        ? "bg-emerald-50 text-emerald-700 font-semibold"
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
                            </Link>
                        );
                    })}
                </nav>
            </aside>

            {/* Mobile Full-Width Docked Liquid-Notch Bottom Bar (4 Master Admin Tabs) */}
            <div className="sm:hidden fixed bottom-0 left-0 right-0 z-40 select-none">
                <nav
                    ref={barRef}
                    aria-label="Master Admin Navigation"
                    className="relative w-full h-[64px]"
                >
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

                    {/* Floating Active Circular Badge */}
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
                        </div>
                    </div>

                    {/* 4 Equal Columns with Aligned Bottom Labels */}
                    <div className="relative z-10 grid grid-cols-4 h-full">
                        {sidebarLinks.map((link, idx) => {
                            const active = idx === activeIndex;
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
                                                : "opacity-100 scale-90 text-slate-400"
                                        }`}
                                    >
                                        <IconComp size={20} strokeWidth={1.75} />
                                    </span>

                                    <span
                                        className={`text-[11px] leading-none tracking-tight whitespace-nowrap transition-colors duration-200 ${
                                            active
                                                ? "liquid-nav-label-active font-bold text-emerald-700"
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

export default AdminSidebar;
