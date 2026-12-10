"use client";

import { useEffect, useRef, useState } from "react";

export default function CustomSelect({
    value,
    onChange,
    name,
    options = [],
    size = "lg",
    className = "",
    ariaLabel,
}) {
    const [open, setOpen] = useState(false);
    const containerRef = useRef(null);

    const normalized = options.map((opt) =>
        typeof opt === "string" ? { value: opt, label: opt } : opt
    );
    const selected = normalized.find((opt) => opt.value === value) || normalized[0];

    useEffect(() => {
        if (!open) return;
        const handleOutside = (e) => {
            if (containerRef.current && !containerRef.current.contains(e.target)) {
                setOpen(false);
            }
        };
        const handleKeyDown = (e) => {
            if (e.key === "Escape") setOpen(false);
        };
        document.addEventListener("mousedown", handleOutside);
        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("mousedown", handleOutside);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [open]);

    const sizeClasses = {
        sm: "h-8 text-xs px-3 rounded-lg",
        md: "h-9 text-xs font-semibold px-3 rounded-lg",
        lg: "h-[42px] text-sm px-3.5 rounded-lg",
    };

    const handleSelect = (optValue) => {
        setOpen(false);
        if (onChange) {
            onChange({ target: { name, value: optValue } });
        }
    };

    return (
        <div ref={containerRef} className={`relative inline-block ${className}`}>
            <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-label={ariaLabel}
                onClick={() => setOpen((prev) => !prev)}
                className={`w-full inline-flex items-center justify-between gap-2 bg-white border border-slate-300/90 hover:border-slate-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 text-slate-800 outline-none transition-colors duration-150 ${
                    sizeClasses[size] || sizeClasses.lg
                }`}
            >
                <span className="truncate text-left">{selected?.label || ""}</span>
                <svg
                    aria-hidden="true"
                    viewBox="0 0 20 20"
                    fill="none"
                    className={`size-4 text-slate-500 shrink-0 transition-transform duration-150 ${
                        open ? "rotate-180" : ""
                    }`}
                >
                    <path
                        d="M6 8l4 4 4-4"
                        stroke="currentColor"
                        strokeWidth="1.75"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                </svg>
            </button>

            {open && (
                <ul
                    role="listbox"
                    className="absolute left-0 right-0 mt-1.5 z-50 min-w-[160px] max-h-64 overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-lg py-1"
                >
                    {normalized.map((opt) => {
                        const isSelected = opt.value === value;
                        return (
                            <li key={opt.value} role="option" aria-selected={isSelected}>
                                <button
                                    type="button"
                                    onClick={() => handleSelect(opt.value)}
                                    className={`w-full px-3 py-2 text-left text-xs sm:text-sm flex items-center justify-between gap-2 transition-colors duration-100 ${
                                        isSelected
                                            ? "bg-emerald-50 text-emerald-900 font-semibold"
                                            : "text-slate-700 hover:bg-slate-50"
                                    }`}
                                >
                                    <span className="truncate">{opt.label}</span>
                                    {isSelected && (
                                        <svg
                                            aria-hidden="true"
                                            viewBox="0 0 20 20"
                                            fill="none"
                                            className="size-4 text-emerald-700 shrink-0"
                                        >
                                            <path
                                                d="M5 10.5l3.5 3.5L15 7"
                                                stroke="currentColor"
                                                strokeWidth="2"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                            />
                                        </svg>
                                    )}
                                </button>
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}
