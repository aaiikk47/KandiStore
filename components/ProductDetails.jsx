"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";
import BuyNowModal from "./BuyNowModal";
import AppIcon from "./AppIcon";
import SellerFollowActions from "./SellerFollowActions";
import { trackEvent } from "@/lib/analytics";
import {
    formatPriceMVR,
    getBusinessTypeMeta,
    buildViberDeepLink,
    buildViberInquiryMessage,
    shareListingToViber,
} from "@/lib/kanditheemu";

const ProductDetails = ({ product }) => {
    const stores = useSelector((state) => state.marketplace.stores);
    const store = stores.find((s) => s.id === product.storeId) || product.store;
    const biz = getBusinessTypeMeta(store?.businessType);

    const [mainImage, setMainImage] = useState(product.images?.[0]);
    const [showBuyNow, setShowBuyNow] = useState(false);
    const [zoomOpen, setZoomOpen] = useState(false);

    const isAnnouncement = product.listingType === "ANNOUNCEMENT";

    useEffect(() => {
        if (!product?.id) return;
        trackEvent("product_view", {
            productId: product.id,
            storeId: store?.id || product.storeId,
            category: product.category,
            meta: {
                itemCode: product.itemCode,
                listingType: product.listingType || "ITEM",
            },
        });
    }, [product?.id, product?.storeId, product?.category, product?.itemCode, product?.listingType, store?.id]);

    const copyItemCode = async () => {
        trackEvent("copy_item_code", {
            productId: product.id,
            storeId: store?.id || product.storeId,
            category: product.category,
            meta: { itemCode: product.itemCode, source: "product_page" },
        });
        try {
            await navigator.clipboard.writeText(product.itemCode);
            toast.success(`Copied Item Code: ${product.itemCode}`);
        } catch {
            toast.success(`Item Code: ${product.itemCode}`);
        }
    };

    const handleViberMessage = async () => {
        trackEvent("viber_click", {
            productId: product.id,
            storeId: store?.id || product.storeId,
            category: product.category,
            meta: { itemCode: product.itemCode, source: "product_page" },
        });
        const msg = buildViberInquiryMessage(product);
        try {
            await navigator.clipboard.writeText(msg);
            toast.success("Inquiry with Item Code copied! Opening Viber...");
        } catch {
            // Optional clipboard
        }
        window.open(buildViberDeepLink(store?.contact), "_blank");
    };

    const handleShareToViber = async () => {
        trackEvent("share_viber", {
            productId: product.id,
            storeId: store?.id || product.storeId,
            category: product.category,
            meta: { itemCode: product.itemCode, source: "product_page" },
        });
        const res = await shareListingToViber(product);
        if (res.method === "viber-fallback") {
            toast.success("Photo link, name, price & details copied! Opening Viber...");
        } else if (res.method === "native-file" || res.method === "native-text") {
            toast.success("Shared listing to Viber!");
        }
    };

    return (
        <div className="flex max-lg:flex-col gap-8 lg:gap-12">
            {/* Image / Poster Gallery */}
            <div className="flex max-sm:flex-col-reverse gap-3 lg:w-[48%]">
                {product.images?.length > 1 && (
                    <div className="flex sm:flex-col gap-2.5 overflow-x-auto">
                        {product.images.map((image, index) => (
                            <button
                                type="button"
                                key={index}
                                onClick={() => setMainImage(image)}
                                className={`bg-slate-100 flex items-center justify-center size-20 rounded-xl border-2 transition-colors duration-150 shrink-0 p-1 ${
                                    mainImage === image ? "border-emerald-600" : "border-transparent"
                                }`}
                            >
                                <Image
                                    src={image}
                                    className="max-h-full max-w-full object-contain"
                                    alt=""
                                    width={80}
                                    height={80}
                                />
                            </button>
                        ))}
                    </div>
                )}

                <div
                    onClick={() => mainImage && setZoomOpen(true)}
                    className={`relative flex-1 flex justify-center items-center min-h-[300px] sm:min-h-[420px] bg-[#F8F8F7] border border-slate-200/80 rounded-2xl p-4 group ${
                        mainImage ? "cursor-zoom-in" : ""
                    }`}
                >
                    {mainImage ? (
                        <Image
                            src={mainImage}
                            alt={product.name}
                            width={600}
                            height={600}
                            className="max-h-[400px] w-auto object-contain rounded-lg"
                        />
                    ) : (
                        <div className="flex flex-col items-center justify-center gap-2 text-slate-400">
                            <AppIcon name="image" size={40} color="light" />
                            <span className="text-sm font-medium">No image uploaded</span>
                        </div>
                    )}
                    {mainImage && (
                        <span className="absolute bottom-3 right-3 bg-slate-950/80 text-white text-xs px-3 py-1.5 rounded-lg flex items-center gap-1.5 opacity-90 group-hover:opacity-100 transition-opacity duration-150">
                            <AppIcon name="zoom-in" size={14} color="white" />
                            <span>View full poster</span>
                        </span>
                    )}
                </div>
            </div>

            {/* Listing Info & Actions */}
            <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2 mb-3">
                    <button
                        type="button"
                        onClick={copyItemCode}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-slate-950 text-white text-xs font-semibold hover:bg-slate-800 active:scale-[0.97] transition-transform duration-150"
                    >
                        <span>Code: {product.itemCode}</span>
                        <AppIcon name="copy" size={13} color="white" />
                    </button>

                    {isAnnouncement ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold">
                            <AppIcon name="megaphone" size={13} color="amberDark" />
                            <span>Island Announcement</span>
                        </span>
                    ) : !product.inStock ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                            <AppIcon name="out-of-stock" size={13} color="rose" />
                            <span>Sold Out</span>
                        </span>
                    ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
                            <AppIcon name="check" size={13} color="emerald" />
                            <span>In Stock</span>
                        </span>
                    )}

                    {product.isPosterOnly && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-semibold">
                            <AppIcon name="image" size={13} color="indigo" />
                            <span>Poster Ad</span>
                        </span>
                    )}
                </div>

                <h1 dir="auto" className="text-2xl sm:text-3xl font-bold text-slate-950 leading-snug">
                    {product.name}
                </h1>

                {!isAnnouncement && (
                    <div className="flex items-baseline my-4 gap-3">
                        <p className="text-2xl sm:text-3xl font-bold text-emerald-700">
                            {formatPriceMVR(product.price)}
                        </p>
                        {product.mrp && product.price && product.mrp > product.price && (
                            <p className="text-lg text-slate-400 line-through">
                                {formatPriceMVR(product.mrp)}
                            </p>
                        )}
                    </div>
                )}

                {product.description ? (
                    <p
                        dir="auto"
                        className="text-slate-600 text-sm sm:text-base leading-relaxed mt-3 whitespace-pre-line"
                    >
                        {product.description}
                    </p>
                ) : (
                    <p className="text-slate-500 text-sm mt-3 italic">
                        Tap the image above to zoom in and read all poster details.
                    </p>
                )}

                {/* Primary Actions */}
                <div className="mt-6 flex flex-col sm:flex-row flex-wrap gap-2.5">
                    {!isAnnouncement && (
                        <button
                            type="button"
                            disabled={!product.inStock}
                            onClick={() => {
                                trackEvent("buy_now_open", {
                                    productId: product.id,
                                    storeId: store?.id || product.storeId,
                                    category: product.category,
                                    meta: { itemCode: product.itemCode, source: "product_page" },
                                });
                                setShowBuyNow(true);
                            }}
                            className="flex-1 min-w-[160px] py-3 px-6 rounded-lg bg-emerald-700 hover:bg-emerald-800 active:scale-[0.98] disabled:bg-slate-300 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-transform duration-150"
                        >
                            <AppIcon name="shopping-bag" size={17} color="white" />
                            <span>{product.inStock ? "Buy" : "Sold Out"}</span>
                        </button>
                    )}

                    {store?.contact && (
                        <button
                            type="button"
                            onClick={handleViberMessage}
                            className="flex-1 min-w-[160px] py-3 px-5 rounded-lg bg-purple-700 hover:bg-purple-800 active:scale-[0.98] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-transform duration-150"
                        >
                            <AppIcon name="chat" size={17} color="white" />
                            <span>Message on Viber</span>
                        </button>
                    )}

                    {store?.contact && (
                        <a
                            href={`tel:${store.contact}`}
                            onClick={() =>
                                trackEvent("call_click", {
                                    productId: product.id,
                                    storeId: store?.id || product.storeId,
                                    category: product.category,
                                    meta: { itemCode: product.itemCode, source: "product_page" },
                                })
                            }
                            className="py-3 px-5 rounded-lg border border-slate-300 hover:bg-slate-50 active:scale-[0.98] text-slate-900 font-semibold text-sm flex items-center justify-center gap-2 transition-transform duration-150"
                        >
                            <AppIcon name="phone" size={16} color="ink" />
                            <span>Call Seller</span>
                        </a>
                    )}
                </div>

                <button
                    type="button"
                    onClick={handleShareToViber}
                    className="mt-3.5 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-emerald-700 transition-colors duration-150"
                >
                    <AppIcon name="share" size={14} color="muted" />
                    <span>Copy listing &amp; Item Code ({product.itemCode}) to share on Viber</span>
                </button>

                {/* Seller, Payment & Delivery Card */}
                {store && (
                    <div className="mt-6 p-4 rounded-xl bg-[#FAFAF9] border border-slate-200/90 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                            <Link
                                href={`/shop/${store.username}`}
                                className="flex items-center gap-2.5 group"
                            >
                                <div className="size-10 rounded-lg overflow-hidden border border-slate-200 bg-white shrink-0">
                                    <Image
                                        src={store.logo}
                                        alt={store.name}
                                        width={40}
                                        height={40}
                                        className="size-full object-cover"
                                    />
                                </div>
                                <div>
                                    <p
                                        dir="auto"
                                        className="text-sm font-semibold text-slate-900 group-hover:text-emerald-700"
                                    >
                                        {store.name}
                                    </p>
                                    <div className="flex flex-wrap items-center gap-2 mt-0.5">
                                        <span className={`text-[11px] font-medium px-2 py-0.5 rounded ${biz.badgeClass}`}>
                                            {biz.label}
                                        </span>
                                        <span className="text-[11px] text-slate-500">
                                            {Number(store.followerCount || 0)}{" "}
                                            {Number(store.followerCount || 0) === 1
                                                ? "follower"
                                                : "followers"}
                                        </span>
                                    </div>
                                </div>
                            </Link>
                            <Link
                                href={`/shop/${store.username}`}
                                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline shrink-0"
                            >
                                <span>Profile</span>
                                <AppIcon name="arrow-right" size={13} color="emerald" />
                            </Link>
                        </div>

                        {/* Follow & Notification Ringer Bar */}
                        <div className="pt-2.5 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
                            <p className="text-xs text-slate-600">
                                Follow &amp; get notified on new listings from this seller
                            </p>
                            <SellerFollowActions store={store} compact />
                        </div>

                        <div className="pt-2.5 border-t border-slate-200/80 grid sm:grid-cols-2 gap-3 text-xs text-slate-600">
                            <div className="flex items-start gap-2">
                                <AppIcon
                                    name={store.offersDelivery ? "delivery" : "shop"}
                                    size={16}
                                    color={store.offersDelivery ? "emerald" : "muted"}
                                    className="mt-0.5"
                                />
                                <div>
                                    <p className="font-medium text-slate-900">
                                        {store.offersDelivery
                                            ? "Island Delivery Available"
                                            : "Pickup in Kanditheemu"}
                                    </p>
                                    {store.offersDelivery && store.deliveryNote && (
                                        <p className="text-slate-500">{store.deliveryNote}</p>
                                    )}
                                </div>
                            </div>

                            <div className="flex items-start gap-2">
                                <AppIcon name="cash" size={16} color="emerald" className="mt-0.5" />
                                <div>
                                    <p className="font-medium text-slate-900">Accepted Payments</p>
                                    <p className="text-slate-500">
                                        {[
                                            store.acceptsCash && "Cash",
                                            store.bmlAccountNumber && "BML Transfer",
                                            store.mibAccountNumber && "MIB Transfer",
                                        ]
                                            .filter(Boolean)
                                            .join(" · ") || "Contact seller"}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {(store.bmlAccountNumber || store.mibAccountNumber) && (
                            <div className="pt-2.5 border-t border-slate-200/80 space-y-1.5 text-xs">
                                {store.bmlAccountNumber && (
                                    <div className="flex items-center justify-between bg-white px-3 py-2 rounded-lg border border-slate-200/80">
                                        <span className="flex items-center gap-2 text-slate-700">
                                            <AppIcon name="bank" size={14} color="rose" />
                                            <span>
                                                <strong>BML:</strong> {store.bmlAccountNumber} (
                                                {store.bmlAccountName})
                                            </span>
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                navigator.clipboard?.writeText(store.bmlAccountNumber);
                                                trackEvent("copy_bank_account", {
                                                    productId: product.id,
                                                    storeId: store?.id || product.storeId,
                                                    meta: { bank: "BML" },
                                                });
                                                toast.success("BML account copied");
                                            }}
                                            className="text-emerald-700 font-semibold hover:underline"
                                        >
                                            Copy
                                        </button>
                                    </div>
                                )}
                                {store.mibAccountNumber && (
                                    <div className="flex items-center justify-between bg-white px-3 py-2 rounded-lg border border-slate-200/80">
                                        <span className="flex items-center gap-2 text-slate-700">
                                            <AppIcon name="bank" size={14} color="emerald" />
                                            <span>
                                                <strong>MIB:</strong> {store.mibAccountNumber} (
                                                {store.mibAccountName})
                                            </span>
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                navigator.clipboard?.writeText(store.mibAccountNumber);
                                                trackEvent("copy_bank_account", {
                                                    productId: product.id,
                                                    storeId: store?.id || product.storeId,
                                                    meta: { bank: "MIB" },
                                                });
                                                toast.success("MIB account copied");
                                            }}
                                            className="text-emerald-700 font-semibold hover:underline"
                                        >
                                            Copy
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </div>

            {showBuyNow && (
                <BuyNowModal
                    product={product}
                    store={store}
                    onClose={() => setShowBuyNow(false)}
                />
            )}

            {zoomOpen && mainImage && (
                <div
                    onClick={() => setZoomOpen(false)}
                    className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
                >
                    <button
                        type="button"
                        onClick={() => setZoomOpen(false)}
                        aria-label="Close zoom"
                        className="absolute top-5 right-5 bg-white/15 hover:bg-white/25 p-2 rounded-full"
                    >
                        <AppIcon name="close" size={20} color="white" />
                    </button>
                    <Image
                        src={mainImage}
                        alt={product.name}
                        width={1200}
                        height={1200}
                        className="max-h-[90vh] max-w-[95vw] w-auto h-auto object-contain rounded-lg"
                    />
                </div>
            )}
        </div>
    );
};

export default ProductDetails;
