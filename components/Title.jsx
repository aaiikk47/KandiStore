"use client";

import Link from "next/link";
import AppIcon from "./AppIcon";

const Title = ({ title, description, visibleButton = true, href = "" }) => {
    return (
        <div className="flex flex-col items-center">
            <h2 className="text-2xl font-semibold text-slate-900 text-center">{title}</h2>
            <Link
                href={href}
                className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm text-slate-600 mt-2"
            >
                <p className="max-w-lg text-center">{description}</p>
                {visibleButton && (
                    <span className="text-emerald-600 font-semibold inline-flex items-center gap-1 hover:underline">
                        <span>View more</span>
                        <AppIcon name="arrow-right" size={14} color="emerald" />
                    </span>
                )}
            </Link>
        </div>
    );
};

export default Title;
