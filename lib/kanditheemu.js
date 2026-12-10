export const CURRENCY_SYMBOL = process.env.NEXT_PUBLIC_CURRENCY_SYMBOL || "MVR ";

export const ISLAND_CATEGORIES = [
    "Homemade Food & Hedhikaa",
    "Restaurant & Cafe",
    "Groceries & Shops",
    "Fresh Fish & Produce",
    "Fashion & Beauty",
    "Electronics",
    "Home & Furniture",
    "Kids & Baby",
    "Services & Rentals",
    "Announcements",
];

export const BUSINESS_TYPES = [
    { value: "INDIVIDUAL", label: "Individual / Personal", badgeClass: "bg-slate-100 text-slate-700" },
    { value: "HOME_BUSINESS", label: "Home Business / Kitchen", badgeClass: "bg-amber-100 text-amber-800" },
    { value: "SHOP", label: "Local Shop", badgeClass: "bg-blue-100 text-blue-800" },
    { value: "RESTAURANT", label: "Restaurant / Cafe", badgeClass: "bg-rose-100 text-rose-800" },
    { value: "SERVICE", label: "Service / Rental", badgeClass: "bg-purple-100 text-purple-800" },
];

export function getBusinessTypeMeta(value) {
    return BUSINESS_TYPES.find((t) => t.value === value) || BUSINESS_TYPES[0];
}

export function formatPriceMVR(price) {
    if (price === null || price === undefined || price === "") {
        return "See Poster / Contact";
    }
    const num = Number(price);
    if (Number.isNaN(num)) return "See Poster / Contact";
    return `${CURRENCY_SYMBOL}${num.toLocaleString("en-US")}`;
}

export function generateNextItemCode(existingProducts = []) {
    let maxNum = 100;
    for (const p of existingProducts) {
        if (p?.itemCode) {
            const match = String(p.itemCode).match(/KND-(\d+)/i);
            if (match) {
                const n = parseInt(match[1], 10);
                if (!Number.isNaN(n) && n > maxNum) maxNum = n;
            }
        }
    }
    return `KND-${maxNum + 1}`;
}

export function sanitizePhone(phone = "") {
    const cleaned = String(phone).replace(/[^\d+]/g, "");
    if (!cleaned) return "";
    if (cleaned.startsWith("+")) return cleaned;
    if (cleaned.startsWith("960")) return `+${cleaned}`;
    if (cleaned.length === 7) return `+960${cleaned}`;
    return cleaned;
}

export function buildViberDeepLink(phone) {
    const formatted = sanitizePhone(phone).replace("+", "%2B");
    return `viber://chat?number=${formatted}`;
}

export function buildViberInquiryMessage(product) {
    const priceText = product.price ? ` (${formatPriceMVR(product.price)})` : "";
    return `Assalaamu Alaikum, I'm interested in "${product.name}" [Code: ${product.itemCode}]${priceText} on KandiStore.`;
}

export function buildViberSharePost(product, origin = "", { includeUrl = true } = {}) {
    const url = origin ? `${origin}/product/${product.id}` : `/product/${product.id}`;
    const priceLine =
        product.listingType === "ANNOUNCEMENT"
            ? "Type: Island Announcement"
            : product.price
            ? `Price: ${formatPriceMVR(product.price)}`
            : "Price: See Poster";
    const desc = product.description
        ? product.description.trim().slice(0, 160) + (product.description.trim().length > 160 ? "..." : "")
        : "";
    return [
        `${product.name}`,
        `Item Code: ${product.itemCode}`,
        priceLine,
        ...(desc ? [`Details: ${desc}`] : []),
        ...(includeUrl ? [`Link: ${url}`] : []),
    ].join("\n");
}

export async function shareListingToViber(product) {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    // Omit URL from text when using navigator.share({ text, url }) so iOS/Viber doesn't append the link twice
    const nativeText = buildViberSharePost(product, origin, { includeUrl: false });
    const fallbackText = buildViberSharePost(product, origin, { includeUrl: true });
    const url = origin ? `${origin}/product/${product.id}` : `/product/${product.id}`;

    // 1. Try native mobile Web Share API with the actual item photo attached (Android/iOS -> pick Viber)
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        try {
            const firstImg = product.images?.[0];
            const imgSrc = typeof firstImg === "string" ? firstImg : firstImg?.src;
            if (imgSrc && typeof navigator.canShare === "function") {
                const res = await fetch(imgSrc);
                if (res.ok) {
                    const blob = await res.blob();
                    const ext = blob.type.includes("png") ? "png" : blob.type.includes("webp") ? "webp" : "jpg";
                    const file = new File([blob], `${product.itemCode || "kandistore"}.${ext}`, {
                        type: blob.type || "image/jpeg",
                    });
                    const shareData = {
                        title: `${product.name} (${product.itemCode})`,
                        text: nativeText,
                        url,
                        files: [file],
                    };
                    if (navigator.canShare(shareData)) {
                        await navigator.share(shareData);
                        return { method: "native-file", text: nativeText };
                    }
                }
            }
            await navigator.share({
                title: `${product.name} (${product.itemCode})`,
                text: nativeText,
                url,
            });
            return { method: "native-text", text: nativeText };
        } catch (err) {
            if (err?.name === "AbortError") {
                return { method: "cancelled", text: nativeText };
            }
        }
    }

    // 2. Fallback: copy full formatted post (Name, Code, Price, Description, URL) + open Viber forward
    try {
        await navigator.clipboard.writeText(fallbackText);
    } catch {
        // Clipboard optional
    }
    if (typeof window !== "undefined") {
        window.open(`viber://forward?text=${encodeURIComponent(fallbackText)}`, "_blank");
    }
    return { method: "viber-fallback", text: fallbackText };
}

export function formatShortDateTime(isoString) {
    if (!isoString) return "";
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return "";
    return new Intl.DateTimeFormat("en-GB", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
        timeZone: "Indian/Maldives",
    }).format(d);
}

export function formatTimeAgo(isoString, nowMs = Date.now()) {
    if (!isoString) return "";
    const then = new Date(isoString).getTime();
    if (Number.isNaN(then)) return "";
    const diffSec = Math.max(0, Math.floor((nowMs - then) / 1000));
    if (diffSec < 60) return "Just now";
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin} min${diffMin === 1 ? "" : "s"} ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr} hour${diffHr === 1 ? "" : "s"} ago`;
    const diffDay = Math.floor(diffHr / 24);
    if (diffDay < 30) return `${diffDay} day${diffDay === 1 ? "" : "s"} ago`;
    const diffMonth = Math.floor(diffDay / 30);
    return `${diffMonth} month${diffMonth === 1 ? "" : "s"} ago`;
}
