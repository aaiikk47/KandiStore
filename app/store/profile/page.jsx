"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";
import { ChevronDown } from "lucide-react";
import { BUSINESS_TYPES, getBusinessTypeMeta } from "@/lib/kanditheemu";
import {
    updateStore,
    removeStore,
    setAuthUser,
    setCurrentSellerStoreId,
} from "@/lib/features/marketplace/marketplaceSlice";
import { setProduct } from "@/lib/features/product/productSlice";
import { createClient } from "@/lib/supabase/client";
import { mapStoreFromDb } from "@/lib/supabase/mappers";
import { compressImageForUpload } from "@/lib/imageCompress";
import AppIcon from "@/components/AppIcon";
import CustomSelect from "@/components/CustomSelect";

function urlBase64ToUint8Array(base64String) {
    const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
        outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
}

function buildFormFromStore(store) {
    return {
        name: store.name || "",
        businessType: store.businessType || "INDIVIDUAL",
        contact: store.contact || "",
        email: store.email || "",
        address: store.address || "Kanditheemu, Shaviyani Atoll",
        description: store.description || "",
        acceptsCash: Boolean(store.acceptsCash),
        bmlAccountName: store.bmlAccountName || "",
        bmlAccountNumber: store.bmlAccountNumber || "",
        mibAccountName: store.mibAccountName || "",
        mibAccountNumber: store.mibAccountNumber || "",
        offersDelivery: Boolean(store.offersDelivery),
        deliveryNote: store.deliveryNote || "",
    };
}

export default function SellerProfilePage() {
    const router = useRouter();
    const dispatch = useDispatch();

    const stores = useSelector((state) => state.marketplace.stores);
    const currentSellerStoreId = useSelector((state) => state.marketplace.currentSellerStoreId);
    const authUser = useSelector((state) => state.marketplace.authUser);
    const products = useSelector((state) => state.product.list);

    const store = stores.find(
        (s) => s.id === currentSellerStoreId || (authUser && s.userId === authUser.id)
    );

    const [logoFile, setLogoFile] = useState(null);
    const [logoPreview, setLogoPreview] = useState(null);
    const [saving, setSaving] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [signingOut, setSigningOut] = useState(false);

    // Collapsible edit sections (minimized by default)
    const [editDetailsOpen, setEditDetailsOpen] = useState(false);
    const [editBankingOpen, setEditBankingOpen] = useState(false);

    // Push notifications toggle state
    const [pushEnabled, setPushEnabled] = useState(false);
    const [pushBusy, setPushBusy] = useState(false);

    const [initialForm, setInitialForm] = useState(null);
    const [form, setForm] = useState({
        name: "",
        businessType: "INDIVIDUAL",
        contact: "",
        email: "",
        address: "",
        description: "",
        acceptsCash: true,
        bmlAccountName: "",
        bmlAccountNumber: "",
        mibAccountName: "",
        mibAccountNumber: "",
        offersDelivery: false,
        deliveryNote: "",
    });

    useEffect(() => {
        if (store) {
            const next = buildFormFromStore(store);
            setForm(next);
            setInitialForm(next);
            setLogoPreview(store.logo || "/logo-website-256.png");
        }
    }, [store]);

    useEffect(() => {
        let mounted = true;
        const checkPush = async () => {
            if (typeof window === "undefined" || !("Notification" in window)) return;
            if (Notification.permission !== "granted" || !("serviceWorker" in navigator)) return;
            try {
                const reg = await navigator.serviceWorker.ready;
                const sub = await reg.pushManager.getSubscription();
                if (mounted && sub) setPushEnabled(true);
            } catch {
                // Ignore
            }
        };
        checkPush();
        return () => {
            mounted = false;
        };
    }, []);

    const isDirty = useMemo(() => {
        if (logoFile) return true;
        if (!initialForm) return false;
        return JSON.stringify(form) !== JSON.stringify(initialForm);
    }, [form, initialForm, logoFile]);

    const onChange = (e) => {
        const { name, value, type, checked } = e.target;
        setForm((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value,
        }));
    };

    const handleLogo = (e) => {
        const file = e.target.files?.[0];
        if (file) {
            setLogoFile(file);
            setLogoPreview(URL.createObjectURL(file));
        }
    };

    const handleToggleNotifications = async () => {
        if (!store?.id || pushBusy) return;

        if (
            typeof window === "undefined" ||
            !("Notification" in window) ||
            !("serviceWorker" in navigator)
        ) {
            toast.error("Add KandiStore to your Home Screen to manage push notifications.");
            return;
        }

        setPushBusy(true);
        try {
            const reg = await navigator.serviceWorker.ready;

            if (pushEnabled) {
                const sub = await reg.pushManager.getSubscription();
                const endpoint = sub?.endpoint;
                if (sub) {
                    await sub.unsubscribe().catch(() => {});
                }
                await fetch("/api/push/subscribe", {
                    method: "DELETE",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ storeId: store.id, endpoint }),
                });
                setPushEnabled(false);
                toast.success("Notifications turned off.");
            } else {
                const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
                if (!vapidKey) {
                    toast.error("Push configuration is not ready yet.");
                    return;
                }
                const permission = await Notification.requestPermission();
                if (permission !== "granted") {
                    toast.error("Notification permission was not granted.");
                    return;
                }
                let sub = await reg.pushManager.getSubscription();
                if (!sub) {
                    sub = await reg.pushManager.subscribe({
                        userVisibleOnly: true,
                        applicationServerKey: urlBase64ToUint8Array(vapidKey),
                    });
                }
                const res = await fetch("/api/push/subscribe", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        storeId: store.id,
                        subscription: sub.toJSON(),
                    }),
                });
                if (!res.ok) {
                    const err = await res.json().catch(() => ({}));
                    toast.error(err.error || "Could not enable notifications.");
                    return;
                }
                setPushEnabled(true);
                toast.success("Notifications turned on!");
            }
        } catch {
            toast.error("Could not update notification settings on this browser.");
        } finally {
            setPushBusy(false);
        }
    };

    const handleSave = async (e) => {
        e.preventDefault();
        if (!store || !authUser) return;
        if (!form.name.trim() || !form.contact.trim() || !form.email.trim()) {
            toast.error("Name, mobile/Viber number, and email are required.");
            return;
        }

        setSaving(true);
        try {
            const supabase = createClient();
            let uploadedLogoUrl = typeof store.logo === "string" ? store.logo : null;

            if (logoFile) {
                const compressedLogo = await compressImageForUpload(logoFile, 512, 0.85);
                const ext = (compressedLogo.name.split(".").pop() || "jpg").toLowerCase();
                const path = `${authUser.id}/logo-${Date.now()}.${ext}`;
                const { error: uploadErr } = await supabase.storage
                    .from("listing-images")
                    .upload(path, compressedLogo, {
                        upsert: true,
                        contentType: compressedLogo.type || "image/jpeg",
                        cacheControl: "31536000",
                    });

                if (uploadErr) {
                    toast.error(`Logo upload failed: ${uploadErr.message}`);
                    setSaving(false);
                    return;
                }
                const { data: pub } = supabase.storage.from("listing-images").getPublicUrl(path);
                uploadedLogoUrl = pub?.publicUrl || uploadedLogoUrl;
            }

            const { data: updated, error } = await supabase
                .from("stores")
                .update({
                    name: form.name.trim(),
                    business_type: form.businessType,
                    contact: form.contact.trim(),
                    email: form.email.trim(),
                    address: form.address.trim() || "Kanditheemu, Shaviyani Atoll",
                    description: form.description.trim() || null,
                    accepts_cash: form.acceptsCash,
                    bml_account_name: form.bmlAccountName.trim() || null,
                    bml_account_number: form.bmlAccountNumber.trim() || null,
                    mib_account_name: form.mibAccountName.trim() || null,
                    mib_account_number: form.mibAccountNumber.trim() || null,
                    offers_delivery: form.offersDelivery,
                    delivery_note: form.deliveryNote.trim() || null,
                    logo: uploadedLogoUrl,
                })
                .eq("id", store.id)
                .select()
                .single();

            if (error) {
                toast.error(error.message);
                setSaving(false);
                return;
            }

            const mapped = mapStoreFromDb(updated);
            dispatch(updateStore(mapped));
            setLogoFile(null);
            setInitialForm(buildFormFromStore(mapped));
            toast.success("Seller profile updated!");
        } finally {
            setSaving(false);
        }
    };

    const handleSignOut = async () => {
        setSigningOut(true);
        try {
            const supabase = createClient();
            await supabase.auth.signOut();
            dispatch(setAuthUser(null));
            dispatch(setCurrentSellerStoreId(null));
            toast.success("Signed out.");
            router.push("/");
        } finally {
            setSigningOut(false);
        }
    };

    const handleDeleteProfile = async () => {
        if (!store) return;
        setDeleting(true);
        try {
            const supabase = createClient();
            const { error } = await supabase.from("stores").delete().eq("id", store.id);
            if (error) {
                toast.error(error.message);
                setDeleting(false);
                return;
            }

            dispatch(setProduct(products.filter((p) => p.storeId !== store.id)));
            dispatch(removeStore(store.id));
            toast.success("Your seller profile has been deleted.");
            router.push("/");
        } finally {
            setDeleting(false);
        }
    };

    if (!store) return null;

    const biz = getBusinessTypeMeta(form.businessType);
    const followerCount = Number(store.followerCount || 0);
    const myListingCount = products.filter((p) => p.storeId === store.id && !p.isHidden).length;

    return (
        <div className={`max-w-3xl space-y-5 ${isDirty ? "pb-28 sm:pb-28" : "pb-8"}`}>
            <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-950">Seller Profile</h1>
                <p className="text-sm text-slate-500 mt-1">
                    Preview how customers see your shop, edit your details, or manage notifications.
                </p>
            </div>

            {/* 1. Customer-Facing Seller Profile Preview */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
                {store.username && (
                    <div className="flex justify-end">
                        <Link
                            href={`/shop/${store.username}`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
                        >
                            <span>View Public Page</span>
                            <AppIcon name="external-link" size={12} color="emerald" />
                        </Link>
                    </div>
                )}

                <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 text-center sm:text-left">
                    <Image
                        src={logoPreview || "/logo-website-256.png"}
                        alt={form.name || store.name}
                        width={96}
                        height={96}
                        className="size-20 sm:size-24 rounded-2xl object-contain bg-[#FAFAF9] p-1.5 border border-slate-200 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                            <h2 dir="auto" className="text-xl font-bold text-slate-950">
                                {form.name || store.name}
                            </h2>
                            <span className={`text-[11px] font-medium px-2 py-0.5 rounded ${biz.badgeClass}`}>
                                {biz.label}
                            </span>
                        </div>

                        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-3 gap-y-1 mt-1 text-xs text-slate-500">
                            <span>@{store.username}</span>
                            <span>·</span>
                            <span className="font-semibold text-slate-800">
                                {followerCount} {followerCount === 1 ? "follower" : "followers"}
                            </span>
                            <span>·</span>
                            <span>
                                {myListingCount} {myListingCount === 1 ? "listing" : "listings"}
                            </span>
                        </div>

                        {form.description && (
                            <p dir="auto" className="text-xs sm:text-sm text-slate-600 mt-2.5 leading-relaxed">
                                {form.description}
                            </p>
                        )}

                        <div className="flex flex-wrap justify-center sm:justify-start gap-x-4 gap-y-1.5 mt-3 text-xs text-slate-600">
                            <span className="inline-flex items-center gap-1.5">
                                <AppIcon name="location" size={14} color="muted" />
                                <span>{form.address || "Kanditheemu"}</span>
                            </span>
                            {form.contact && (
                                <span className="inline-flex items-center gap-1.5">
                                    <AppIcon name="phone" size={14} color="muted" />
                                    <span>{form.contact}</span>
                                </span>
                            )}
                            {form.offersDelivery && (
                                <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                                    <AppIcon name="delivery" size={14} color="emerald" />
                                    <span>{form.deliveryNote || "Island Delivery Available"}</span>
                                </span>
                            )}
                        </div>

                        {(form.acceptsCash || form.bmlAccountNumber || form.mibAccountNumber) && (
                            <div className="flex flex-wrap justify-center sm:justify-start gap-1.5 mt-3 text-[11px]">
                                {form.acceptsCash && (
                                    <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium">
                                        Cash
                                    </span>
                                )}
                                {form.bmlAccountNumber && (
                                    <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium">
                                        BML: {form.bmlAccountNumber}
                                    </span>
                                )}
                                {form.mibAccountNumber && (
                                    <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium">
                                        MIB: {form.mibAccountNumber}
                                    </span>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <form id="seller-profile-form" onSubmit={handleSave} className="space-y-4">
                {/* 2. Collapsible Edit Seller & Business Details (including Island Delivery) */}
                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                    <button
                        type="button"
                        onClick={() => setEditDetailsOpen((prev) => !prev)}
                        aria-expanded={editDetailsOpen}
                        className="w-full p-5 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 transition-colors"
                    >
                        <div className="flex items-center gap-3 min-w-0">
                            <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200/70 shrink-0">
                                <AppIcon name="user" size={18} color="emerald" />
                            </div>
                            <div className="min-w-0">
                                <h2 className="font-semibold text-slate-900 text-sm sm:text-base">
                                    Edit Seller &amp; Business Details
                                </h2>
                                <p className="text-xs text-slate-500 mt-0.5 truncate">
                                    Name, photo, contact, location, bio &amp; island delivery
                                </p>
                            </div>
                        </div>
                        <ChevronDown
                            className={`size-5 text-slate-400 shrink-0 transition-transform duration-200 ${
                                editDetailsOpen ? "rotate-180" : ""
                            }`}
                        />
                    </button>

                    {editDetailsOpen && (
                        <div className="px-5 pb-5 sm:px-6 sm:pb-6 pt-2 border-t border-slate-100 space-y-4">
                            <label className="inline-flex items-center gap-4 cursor-pointer">
                                <Image
                                    src={logoPreview || "/logo-website-256.png"}
                                    alt={form.name || "Profile logo"}
                                    width={80}
                                    height={80}
                                    className="size-16 rounded-xl object-contain bg-slate-50 p-1 border border-slate-200"
                                />
                                <div className="text-xs text-slate-600">
                                    <p className="font-semibold text-slate-800">
                                        Change Profile Photo / Logo
                                    </p>
                                    <p>Tap to upload a new photo</p>
                                </div>
                                <input type="file" accept="image/*" onChange={handleLogo} hidden />
                            </label>

                            <div className="grid sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        Full Name / Shop or Restaurant Name *
                                    </label>
                                    <input
                                        name="name"
                                        autoComplete="name"
                                        dir="auto"
                                        required
                                        value={form.name}
                                        onChange={onChange}
                                        placeholder="e.g. Aishath's Kitchen / Coral Cafe"
                                        className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm outline-none focus:border-emerald-600"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        Seller / Business Type
                                    </label>
                                    <CustomSelect
                                        name="businessType"
                                        size="lg"
                                        ariaLabel="Seller or Business Type"
                                        value={form.businessType}
                                        onChange={onChange}
                                        options={BUSINESS_TYPES}
                                        className="w-full"
                                    />
                                </div>
                            </div>

                            <div className="grid sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        Mobile / Viber Number *
                                    </label>
                                    <input
                                        name="contact"
                                        type="tel"
                                        autoComplete="tel"
                                        required
                                        value={form.contact}
                                        onChange={onChange}
                                        placeholder="e.g. +960 7781234"
                                        className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm outline-none focus:border-emerald-600"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        Email Address *
                                    </label>
                                    <input
                                        name="email"
                                        type="email"
                                        autoComplete="email"
                                        required
                                        value={form.email}
                                        onChange={onChange}
                                        placeholder="you@example.com"
                                        className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm outline-none focus:border-emerald-600"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    House Name / Location in Kanditheemu
                                </label>
                                <input
                                    name="address"
                                    autoComplete="street-address"
                                    dir="auto"
                                    value={form.address}
                                    onChange={onChange}
                                    placeholder="e.g. Harbor Front, Kanditheemu"
                                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm outline-none focus:border-emerald-600"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Short Bio / Opening Hours (Optional)
                                </label>
                                <textarea
                                    name="description"
                                    dir="auto"
                                    rows={3}
                                    value={form.description}
                                    onChange={onChange}
                                    placeholder="Tell buyers what you sell or your opening hours..."
                                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm outline-none focus:border-emerald-600"
                                />
                            </div>

                            {/* Island Delivery Setup (inside Seller & Business Details) */}
                            <div className="pt-3 border-t border-slate-100 space-y-3">
                                <p className="font-semibold text-slate-900 text-xs sm:text-sm flex items-center gap-2">
                                    <AppIcon name="delivery" size={16} color="emerald" />
                                    <span>Island Delivery</span>
                                </p>

                                <label className="flex items-center gap-2.5 cursor-pointer text-sm text-slate-700">
                                    <input
                                        type="checkbox"
                                        name="offersDelivery"
                                        checked={form.offersDelivery}
                                        onChange={onChange}
                                        className="accent-emerald-700 size-4"
                                    />
                                    <span>I offer delivery within Kanditheemu</span>
                                </label>

                                {form.offersDelivery && (
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                                            Delivery Note (Fee / Hours)
                                        </label>
                                        <input
                                            name="deliveryNote"
                                            dir="auto"
                                            value={form.deliveryNote}
                                            onChange={onChange}
                                            placeholder="e.g. Free delivery after 4 PM or MVR 10 fee"
                                            className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm outline-none focus:border-emerald-600"
                                        />
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {/* 3. Collapsible Edit Payment & Banking Details */}
                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                    <button
                        type="button"
                        onClick={() => setEditBankingOpen((prev) => !prev)}
                        aria-expanded={editBankingOpen}
                        className="w-full p-5 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 transition-colors"
                    >
                        <div className="flex items-center gap-3 min-w-0">
                            <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200/70 shrink-0">
                                <AppIcon name="bank" size={18} color="emerald" />
                            </div>
                            <div className="min-w-0">
                                <h2 className="font-semibold text-slate-900 text-sm sm:text-base">
                                    Edit Payment &amp; Banking Details
                                </h2>
                                <p className="text-xs text-slate-500 mt-0.5 truncate">
                                    Cash acceptance, BML &amp; MIB account numbers
                                </p>
                            </div>
                        </div>
                        <ChevronDown
                            className={`size-5 text-slate-400 shrink-0 transition-transform duration-200 ${
                                editBankingOpen ? "rotate-180" : ""
                            }`}
                        />
                    </button>

                    {editBankingOpen && (
                        <div className="px-5 pb-5 sm:px-6 sm:pb-6 pt-2 border-t border-slate-100 space-y-4">
                            <label className="flex items-center gap-2.5 cursor-pointer text-sm text-slate-700">
                                <input
                                    type="checkbox"
                                    name="acceptsCash"
                                    checked={form.acceptsCash}
                                    onChange={onChange}
                                    className="accent-emerald-700 size-4"
                                />
                                <AppIcon name="cash" size={17} color="emerald" />
                                <span>Accept Cash Payment</span>
                            </label>

                            <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        BML Account Name
                                    </label>
                                    <input
                                        name="bmlAccountName"
                                        value={form.bmlAccountName}
                                        onChange={onChange}
                                        placeholder="Account holder name"
                                        className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm outline-none focus:border-emerald-600"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        BML Account Number
                                    </label>
                                    <input
                                        name="bmlAccountNumber"
                                        value={form.bmlAccountNumber}
                                        onChange={onChange}
                                        placeholder="7730XXXXXXXXX"
                                        className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm outline-none focus:border-emerald-600"
                                    />
                                </div>
                            </div>

                            <div className="grid sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        MIB Account Name
                                    </label>
                                    <input
                                        name="mibAccountName"
                                        value={form.mibAccountName}
                                        onChange={onChange}
                                        placeholder="Account holder name"
                                        className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm outline-none focus:border-emerald-600"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        MIB Account Number
                                    </label>
                                    <input
                                        name="mibAccountNumber"
                                        value={form.mibAccountNumber}
                                        onChange={onChange}
                                        placeholder="9010XXXXXXXXXXXXX"
                                        className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm outline-none focus:border-emerald-600"
                                    />
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </form>

            {/* 4. Notifications On / Off Toggle */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                    <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200/70 shrink-0">
                        <AppIcon name="bell" size={18} color="emerald" />
                    </div>
                    <div>
                        <h2 className="font-semibold text-slate-900 text-sm sm:text-base">
                            Notifications
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                            {pushEnabled
                                ? "On — You receive instant mobile order alerts on this device."
                                : "Off — Turn on to receive instant mobile order alerts."}
                        </p>
                    </div>
                </div>
                <button
                    type="button"
                    role="switch"
                    aria-checked={pushEnabled}
                    disabled={pushBusy}
                    onClick={handleToggleNotifications}
                    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors duration-200 disabled:opacity-60 ${
                        pushEnabled ? "bg-emerald-700" : "bg-slate-300"
                    }`}
                >
                    <span
                        className={`inline-block size-5 rounded-full bg-white shadow-xs transition-transform duration-200 ${
                            pushEnabled ? "translate-x-6" : "translate-x-1"
                        }`}
                    />
                </button>
            </div>

            {/* 5. Account / Sign Out Section */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="font-semibold text-slate-900 text-sm sm:text-base">Account</h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                        Signed in as <strong>{authUser?.email}</strong>
                    </p>
                </div>
                <button
                    type="button"
                    disabled={signingOut}
                    onClick={handleSignOut}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs sm:text-sm font-semibold disabled:opacity-60 shrink-0"
                >
                    <AppIcon name="logout" size={15} color="ink" />
                    <span>{signingOut ? "Signing out..." : "Sign Out"}</span>
                </button>
            </div>

            {/* 6. Delete Seller Profile Section */}
            <div className="bg-rose-50/60 border border-rose-200 rounded-xl p-5 sm:p-6 space-y-3">
                <h2 className="font-semibold text-rose-900 flex items-center gap-2 text-sm sm:text-base">
                    <AppIcon name="trash" size={17} color="rose" />
                    <span>Delete Seller Profile</span>
                </h2>
                <p className="text-xs sm:text-sm text-rose-800/80">
                    Permanently delete your seller profile and all listings under{" "}
                    <strong>{store.name}</strong>. This cannot be undone.
                </p>

                {!confirmDelete ? (
                    <button
                        type="button"
                        onClick={() => setConfirmDelete(true)}
                        className="px-4 py-2 rounded-lg border border-rose-300 bg-white hover:bg-rose-50 text-rose-700 text-xs font-semibold"
                    >
                        Delete Seller Profile
                    </button>
                ) : (
                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                        <button
                            type="button"
                            disabled={deleting}
                            onClick={handleDeleteProfile}
                            className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold disabled:opacity-60"
                        >
                            {deleting ? "Deleting..." : "Yes, Delete Permanently"}
                        </button>
                        <button
                            type="button"
                            onClick={() => setConfirmDelete(false)}
                            className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold"
                        >
                            Cancel
                        </button>
                    </div>
                )}
            </div>

            {/* Sticky Bottom Save Bar — positioned cleanly above docked mobile bottom bar */}
            {isDirty && (
                <div className="fixed bottom-[calc(4rem+env(safe-area-inset-bottom,0px))] sm:bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur border-t border-slate-200 px-4 sm:px-6 py-3 shadow-lg">
                    <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
                        <p className="text-xs sm:text-sm font-medium text-slate-700">
                            Unsaved profile changes
                        </p>
                        <div className="flex items-center gap-2 shrink-0">
                            <button
                                type="button"
                                onClick={() => {
                                    if (initialForm) setForm(initialForm);
                                    setLogoFile(null);
                                    setLogoPreview(store.logo || "/logo-website-256.png");
                                }}
                                className="px-3.5 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs sm:text-sm font-medium"
                            >
                                Discard
                            </button>
                            <button
                                type="submit"
                                form="seller-profile-form"
                                disabled={saving}
                                className="px-5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 active:scale-[0.98] text-white font-semibold text-xs sm:text-sm transition-transform duration-150 disabled:opacity-60"
                            >
                                {saving ? "Saving..." : "Save Changes"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
