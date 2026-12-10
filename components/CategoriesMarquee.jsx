"use client";

import Link from "next/link";
import { ISLAND_CATEGORIES } from "@/lib/kanditheemu";

const CategoriesMarquee = () => {
    const items = [...ISLAND_CATEGORIES, ...ISLAND_CATEGORIES];

    return (
        <div className="overflow-hidden w-full relative max-w-6xl mx-auto select-none group">
            <div className="absolute left-0 top-0 h-full w-12 sm:w-20 z-10 pointer-events-none bg-gradient-to-r from-[#F6F9FF] to-transparent" />
            <div className="flex w-max animate-[marqueeScroll_28s_linear_infinite] sm:animate-[marqueeScroll_42s_linear_infinite] group-hover:[animation-play-state:paused] gap-2.5">
                {items.map((category, index) => (
                    <Link
                        key={`${category}-${index}`}
                        href={
                            category === "Announcements"
                                ? "/shop?type=ANNOUNCEMENT"
                                : `/shop?category=${encodeURIComponent(category)}`
                        }
                        className="px-4 py-2 bg-white border border-slate-200/80 rounded-lg text-slate-600 text-xs sm:text-sm font-medium whitespace-nowrap hover:bg-emerald-700 hover:text-white hover:border-emerald-700 active:scale-[0.97] transition-colors duration-150 shrink-0"
                    >
                        {category}
                    </Link>
                ))}
            </div>
            <div className="absolute right-0 top-0 h-full w-12 sm:w-20 z-10 pointer-events-none bg-gradient-to-l from-[#F6F9FF] to-transparent" />
        </div>
    );
};

export default CategoriesMarquee;
