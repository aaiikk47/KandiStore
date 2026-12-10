"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";
import { BUSINESS_TYPES } from "@/lib/kanditheemu";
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

    return (
        <div className={`max-w-3xl space-y-8 ${isDirty ? "pb-32" : "pb-20"}`}>
            <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-950">Seller Profile</h1>
                <p className="text-sm text-slate-500 mt-1">
                    View and update your KandiStore seller details, BML/MIB banking info,
                    notifications, and delivery settings.
                </p>
            </div>

            <form id="seller-profile-form" onSubmit={handleSave} className="space-y-6">
                <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
                    <h2 className="font-semibold text-slate-900 flex items-center gap-2">
                        <AppIcon name="user" size={18} color="emerald" />
                        <span>Seller &amp; Business Details</span>
                    </h2>

                    <label className="inline-flex items-center gap-4 cursor-pointer">
                        <Image
                            src={logoPreview || "/logo-website-256.png"}
                            alt={form.name || "Profile logo"}
                            width={80}
                            height={80}
                            className="size-16 rounded-xl object-contain bg-slate-50 p-1 border border-slate-200"
                        />
                        <div className="text-xs text-slate-600">
                            <p className="font-semibold text-slate-800">Change Profile Photo / Logo</p>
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
                </div>

                {/* Banking & Payment Details */}
                <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
                    <h2 className="font-semibold text-slate-900 flex items-center gap-2">
                        <AppIcon name="bank" size={18} color="emerald" />
                        <span>Payment &amp; Banking Details</span>
                    </h2>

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

                {/* Notifications On / Off Toggle (right after Banking Details) */}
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

                {/* Delivery Option */}
                <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
                    <h2 className="font-semibold text-slate-900 flex items-center gap-2">
                        <AppIcon name="delivery" size={18} color="emerald" />
                        <span>Island Delivery</span>
                    </h2>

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
            </form>

            {/* Sign Out Section (before Delete Seller Profile) */}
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

            {/* Delete Seller Profile Section */}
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

            {/* Sticky Bottom Save Bar — shown only when a change is made */}
            {isDirty && (
                <div className="fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur border-t border-slate-200 px-4 sm:px-6 py-3 shadow-lg">
                    <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
                        <p className="text-xs sm:text-sm font-medium text-slate-700">
                            You have unsaved profile changes
                        </p>
                        <div className="flex items-center gap-2 shrink-0">
                            <button
                                type="button"
                                onClick={() => {
                                    if (initialForm) setForm(initialForm);
                                    setLogoFile(null);
                                    setLogoPreview(store.logo || "/logo-website-256.png");
                                }}
                                className="px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs sm:text-sm font-medium"
                            >
                                Discard
                            </button>
                            <button
                                type="submit"
                                form="seller-profile-form"
                                disabled={saving}
                                className="px-5 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 active:scale-[0.98] text-white font-semibold text-xs sm:text-sm transition-transform duration-150 disabled:opacity-60"
                            >
                                {saving ? "Saving..." : "Save Profile Changes"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
