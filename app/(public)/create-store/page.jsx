"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";
import { assets } from "@/assets/assets";
import { BUSINESS_TYPES } from "@/lib/kanditheemu";
import {
    addStore,
    setAuthUser,
    setCurrentSellerStoreId,
} from "@/lib/features/marketplace/marketplaceSlice";
import { createClient } from "@/lib/supabase/client";
import { mapStoreFromDb } from "@/lib/supabase/mappers";
import AppIcon from "@/components/AppIcon";
import CustomSelect from "@/components/CustomSelect";

function slugifyStoreName(name) {
    const base = String(name || "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 32);
    return base.length >= 2 ? base : `seller-${Date.now().toString().slice(-6)}`;
}

export default function CreateStore() {
    const router = useRouter();
    const dispatch = useDispatch();
    const authUser = useSelector((state) => state.marketplace.authUser);
    const authLoaded = useSelector((state) => state.marketplace.authLoaded);
    const stores = useSelector((state) => state.marketplace.stores);

    const existingStore = authUser
        ? stores.find((s) => s.userId === authUser.id)
        : null;
    const [switchingAccount, setSwitchingAccount] = useState(false);

    const handleAccountSignOut = async (redirectTo = "/") => {
        setSwitchingAccount(true);
        try {
            const supabase = createClient();
            await supabase.auth.signOut();
            dispatch(setAuthUser(null));
            dispatch(setCurrentSellerStoreId(null));
            router.push(redirectTo);
            router.refresh();
        } finally {
            setSwitchingAccount(false);
        }
    };

    const [logoFile, setLogoFile] = useState(null);
    const [logoPreview, setLogoPreview] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [form, setForm] = useState({
        name: "",
        businessType: "INDIVIDUAL",
        contact: "",
        email: "",
        address: "Kanditheemu, Shaviyani Atoll",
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
        if (existingStore) {
            router.replace("/store/profile");
        }
    }, [existingStore, router]);

    useEffect(() => {
        if (authUser?.email && !form.email) {
            setForm((prev) => ({ ...prev, email: authUser.email }));
        }
    }, [authUser, form.email]);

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

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!authUser) {
            toast.error("Please sign in first to create your seller profile.");
            router.push("/auth?next=/create-store");
            return;
        }
        if (!form.name.trim() || !form.contact.trim() || !form.email.trim()) {
            toast.error("Please fill in your name, mobile/Viber number, and email.");
            return;
        }

        setSubmitting(true);
        try {
            const supabase = createClient();
            let uploadedLogoUrl = null;

            if (logoFile) {
                const ext = (logoFile.name.split(".").pop() || "jpg").toLowerCase();
                const path = `${authUser.id}/logo-${Date.now()}.${ext}`;
                const { error: uploadErr } = await supabase.storage
                    .from("listing-images")
                    .upload(path, logoFile, { upsert: true });

                if (uploadErr) {
                    toast.error(`Logo upload failed: ${uploadErr.message}`);
                    setSubmitting(false);
                    return;
                }
                const { data: pub } = supabase.storage.from("listing-images").getPublicUrl(path);
                uploadedLogoUrl = pub?.publicUrl || null;
            }

            const baseSlug = slugifyStoreName(form.name);
            const { data: slugClash } = await supabase
                .from("stores")
                .select("id")
                .eq("username", baseSlug)
                .maybeSingle();

            const generatedUsername = slugClash
                ? `${baseSlug.slice(0, 30)}-${Date.now().toString().slice(-4)}`
                : baseSlug;

            const { data: created, error } = await supabase
                .from("stores")
                .insert({
                    user_id: authUser.id,
                    name: form.name.trim(),
                    username: generatedUsername,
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
                    is_active: true,
                    is_banned: false,
                })
                .select()
                .single();

            if (error) {
                toast.error(error.message);
                setSubmitting(false);
                return;
            }

            dispatch(addStore(mapStoreFromDb(created)));
            toast.success("Seller profile created! You can post items immediately.");
            router.push("/store");
        } finally {
            setSubmitting(false);
        }
    };

    if (authLoaded && !authUser) {
        return (
            <div className="min-h-[65vh] flex items-center justify-center px-4">
                <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 text-center">
                    <h1 className="text-xl font-bold text-slate-950">Sign In to Become a Seller</h1>
                    <p className="text-sm text-slate-600 mt-2">
                        Sign in with Google or email first, then set up your free KandiStore seller
                        profile in under a minute.
                    </p>
                    <Link
                        href="/auth?next=/create-store"
                        className="mt-6 inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold"
                    >
                        <span>Sign In / Create Free Account</span>
                        <AppIcon name="arrow-right" size={15} color="white" />
                    </Link>
                </div>
            </div>
        );
    }

    if (existingStore) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center text-sm text-slate-500">
                Opening your seller profile...
            </div>
        );
    }

    return (
        <div className="mx-4 sm:mx-6 my-10 mb-24">
            <form onSubmit={handleSubmit} className="max-w-3xl mx-auto space-y-6">
                <div>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
                        <AppIcon name="check" size={14} color="emerald" />
                        <span>100% Free · Instant Publish (No Approval Wait)</span>
                    </span>
                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 mt-3">
                        Set Up Your Seller Profile
                    </h1>
                    <p className="text-sm text-slate-500 mt-1">
                        For Kanditheemu residents, home kitchens, local shops, restaurants, and
                        service providers. Fill this once and post anytime.
                    </p>
                </div>

                {/* Signed-in Account Strip with Switch Account / Sign Out */}
                <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                        <p className="text-[11px] font-medium text-slate-400">Signed in as</p>
                        <p className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                            {authUser?.email}
                        </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                        <button
                            type="button"
                            disabled={switchingAccount}
                            onClick={() => handleAccountSignOut("/auth?next=/create-store")}
                            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold transition-colors disabled:opacity-60"
                        >
                            Switch Account
                        </button>
                        <button
                            type="button"
                            disabled={switchingAccount}
                            onClick={() => handleAccountSignOut("/")}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50/70 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition-colors disabled:opacity-60"
                        >
                            <AppIcon name="logout" size={13} color="rose" />
                            <span>Sign Out</span>
                        </button>
                    </div>
                </div>

                {/* Basic Identity */}
                <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
                    <h2 className="font-semibold text-slate-900 flex items-center gap-2">
                        <AppIcon name="user" size={18} color="emerald" />
                        <span>1. Seller &amp; Business Details</span>
                    </h2>

                    <label className="inline-flex items-center gap-4 cursor-pointer">
                        <Image
                            src={logoPreview || "/logo-website-256.png"}
                            alt="Profile logo"
                            width={80}
                            height={80}
                            className="size-16 rounded-xl object-cover border border-slate-200"
                        />
                        <div className="text-xs text-slate-600">
                            <p className="font-semibold text-slate-800">Profile Photo / Shop Logo (Optional)</p>
                            <p>Tap to upload from your phone</p>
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
                                Seller / Business Type (Optional)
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
                            Short Bio / Opening Hours (Optional — English or Dhivehi)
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
                        <span>2. Payment &amp; Banking Details (BML, MIB &amp; Cash)</span>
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
                                BML Account Name (Optional)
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
                                BML Account Number (Optional)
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
                                MIB Account Name (Optional)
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
                                MIB Account Number (Optional)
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

                {/* Delivery Option */}
                <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
                    <h2 className="font-semibold text-slate-900 flex items-center gap-2">
                        <AppIcon name="delivery" size={18} color="emerald" />
                        <span>3. Island Delivery (Optional)</span>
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

                <button
                    type="submit"
                    disabled={submitting}
                    className="w-full sm:w-auto px-8 py-3 rounded-lg bg-emerald-700 hover:bg-emerald-800 active:scale-[0.98] text-white font-semibold text-sm transition-transform duration-150 disabled:opacity-60"
                >
                    {submitting ? "Creating profile..." : "Create Free Profile & Start Listing"}
                </button>
            </form>
        </div>
    );
}
