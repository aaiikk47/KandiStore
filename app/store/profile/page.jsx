"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";
import { assets } from "@/assets/assets";
import { BUSINESS_TYPES } from "@/lib/kanditheemu";
import { updateStore, removeStore } from "@/lib/features/marketplace/marketplaceSlice";
import { setProduct } from "@/lib/features/product/productSlice";
import { createClient } from "@/lib/supabase/client";
import { mapStoreFromDb } from "@/lib/supabase/mappers";
import { compressImageForUpload } from "@/lib/imageCompress";
import AppIcon from "@/components/AppIcon";
import CustomSelect from "@/components/CustomSelect";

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
            setForm({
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
            });
            setLogoPreview(store.logo || null);
        }
    }, [store]);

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

            dispatch(updateStore(mapStoreFromDb(updated)));
            setLogoFile(null);
            toast.success("Seller profile updated!");
        } finally {
            setSaving(false);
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
        <div className="max-w-3xl pb-20 space-y-8">
            <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-950">Seller Profile</h1>
                <p className="text-sm text-slate-500 mt-1">
                    View and update your KandiStore seller details, BML/MIB banking info, and delivery
                    settings.
                </p>
            </div>

            <form onSubmit={handleSave} className="space-y-6">
                <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
                    <h2 className="font-semibold text-slate-900 flex items-center gap-2">
                        <AppIcon name="user" size={18} color="emerald" />
                        <span>Seller &amp; Business Details</span>
                    </h2>

                    <label className="inline-flex items-center gap-4 cursor-pointer">
                        <Image
                            src={logoPreview || assets.upload_area}
                            alt={form.name || "Profile logo"}
                            width={80}
                            height={80}
                            className="size-16 rounded-xl object-cover border border-slate-200"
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

                <button
                    type="submit"
                    disabled={saving}
                    className="w-full sm:w-auto px-7 py-3 rounded-lg bg-emerald-700 hover:bg-emerald-800 active:scale-[0.98] text-white font-semibold text-sm transition-transform duration-150 disabled:opacity-60"
                >
                    {saving ? "Saving changes..." : "Save Profile Changes"}
                </button>
            </form>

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
        </div>
    );
}
