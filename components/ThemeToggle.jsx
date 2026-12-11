"use client";

import { useEffect, useState } from "react";
import AppIcon from "@/components/AppIcon";

export default function ThemeToggle({ className = "", showLabel = false }) {
    const [dark, setDark] = useState(false);

    useEffect(() => {
        if (typeof document !== "undefined") {
            setDark(document.documentElement.classList.contains("dark"));
        }
    }, []);

    const toggleTheme = () => {
        const next = !dark;
        setDark(next);
        document.documentElement.classList.toggle("dark", next);
        try {
            localStorage.setItem("kandistore_theme", next ? "dark" : "light");
        } catch {
            // Ignore storage errors
        }
    };

    return (
        <button
            type="button"
            onClick={toggleTheme}
            aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
            title={dark ? "Light mode" : "Dark mode"}
            className={`inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors duration-150 shrink-0 ${
                showLabel ? "px-3 py-2.5 text-sm font-medium text-slate-800" : "size-9"
            } ${className}`}
        >
            <AppIcon
                name={dark ? "sun" : "moon"}
                size={18}
                color={dark ? "amber" : "ink"}
            />
            {showLabel && <span>{dark ? "Light Mode" : "Dark Mode"}</span>}
        </button>
    );
}
