"use client";

import iconsLock from "@/icons8.json";

const COLOR_HEX = {
    ink: "0F172A",
    slate: "475569",
    muted: "64748B",
    light: "94A3B8",
    white: "FFFFFF",
    emerald: "385CAB",
    emeraldDark: "07215A",
    amber: "D97706",
    amberDark: "92400E",
    rose: "E11D48",
    purple: "7C3AED",
    indigo: "4F46E5",
    blue: "2563EB",
};

export function getIcons8Url(name, size = 20, color = "slate") {
    const item = iconsLock.icons.items[name];
    if (!item) return "";
    const hex = COLOR_HEX[color] || String(color).replace(/^#/, "");
    const px = Math.max(24, Math.min(96, Number(size) * 2));
    return `https://img.icons8.com/?id=${item.id}&format=png&size=${px}&color=${hex}`;
}

export default function AppIcon({
    name,
    size = 18,
    color = "slate",
    className = "",
    alt = "",
}) {
    const src = getIcons8Url(name, size, color);
    if (!src) return null;

    return (
        <img
            src={src}
            alt={alt}
            width={size}
            height={size}
            data-icon-color={color}
            style={{ width: size, height: size }}
            className={`inline-block shrink-0 select-none ${className}`}
            loading="lazy"
            decoding="async"
        />
    );
}
