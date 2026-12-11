"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";
import { assets } from "@/assets/assets";
import { ISLAND_CATEGORIES } from "@/lib/kanditheemu";
import { addProduct } from "@/lib/features/product/productSlice";
import { incrementStoreTotalListings } from "@/lib/features/marketplace/marketplaceSlice";
import { createClient } from "@/lib/supabase/client";
import { mapProductFromDb } from "@/lib/supabase/mappers";
import { compressImageForUpload } from "@/lib/imageCompress";
import AppIcon from "@/components/AppIcon";
import CustomSelect from "@/components/CustomSelect";

export default function StoreAddProduct() {
    const router = useRouter();
    const dispatch = useDispatch();

    const stores = useSelector((state) => state.marketplace.stores);
    const currentSellerStoreId = useSelector((state) => state.marketplace.currentSellerStoreId);
    const authUser = useSelector((state) => state.marketplace.authUser);
    const store = stores.find(
        (s) => s.id === currentSellerStoreId || (authUser && s.userId === authUser.id)
    );

    const [listingType, setListingType] = useState("ITEM");
    const [isPosterOnly, setIsPosterOnly] = useState(false);
    const [imageFiles, setImageFiles] = useState([]);
    const [imagePreviews, setImagePreviews] = useState([]);
    const [submitting, setSubmitting] = useState(false);
    const [form, setForm] = useState({
        name: "",
        price: "",
        mrp: "",
        category: ISLAND_CATEGORIES[0],
        description: "",
    });

    const handleImages = (e) => {
        const files = Array.from(e.target.files || []).slice(0, 4);
        setImageFiles(files);
        setImagePreviews(files.map((file) => URL.createObjectURL(file)));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!authUser || !store) {
            toast.error("Please set up your seller profile first.");
            return;
        }
        if (!form.name.trim()) {
            toast.error("Please enter a title for your listing.");
            return;
        }

        setSubmitting(true);
        try {
            const supabase = createClient();

            // Compress & upload all images in parallel for fast publishing
            const uploadedUrls = await Promise.all(
                imageFiles.map(async (rawFile, i) => {
                    const file = await compressImageForUpload(rawFile);
                    const ext = (file.name.split(".").pop() || "webp").toLowerCase();
                    const path = `${authUser.id}/listing-${Date.now()}-${i}.${ext}`;
                    const { error: uploadErr } = await supabase.storage
                        .from("listing-images")
                        .upload(path, file, {
                            upsert: false,
                            contentType: file.type || "image/webp",
                            cacheControl: "31536000",
                        });

                    if (uploadErr) {
                        throw new Error(`Image upload failed: ${uploadErr.message}`);
                    }
                    const { data: pub } = supabase.storage.from("listing-images").getPublicUrl(path);
                    return pub?.publicUrl || null;
                })
            ).then((urls) => urls.filter(Boolean));

            const { data: inserted, error } = await supabase
                .from("products")
                .insert({
                    store_id: store.id,
                    user_id: authUser.id,
                    item_code: "", // auto-assigned KND-101 by DB trigger
                    listing_type: listingType,
                    is_poster_only: isPosterOnly,
                    name: form.name.trim(),
                    description: form.description.trim() || null,
                    price: listingType === "ANNOUNCEMENT" || !form.price ? null : Number(form.price),
                    mrp: listingType === "ANNOUNCEMENT" || !form.mrp ? null : Number(form.mrp),
                    category: listingType === "ANNOUNCEMENT" ? "Announcements" : form.category,
                    images: uploadedUrls,
                    in_stock: true,
                })
                .select()
                .single();

            if (error) {
                toast.error(error.message);
                setSubmitting(false);
                return;
            }

            const mapped = mapProductFromDb(inserted, new Map([[store.id, store]]));
            dispatch(addProduct(mapped));
            dispatch(incrementStoreTotalListings(store.id));

            // Notify subscribers (all-listings subscribers + followers of this seller)
            fetch("/api/listings/notify", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ productId: inserted.id }),
                keepalive: true,
            }).catch(() => {
                // Non-blocking: listing is already published
            });

            toast.success(`Published! Public Item Code: ${mapped.itemCode}`);
            router.push("/store/manage-product");
        } catch (err) {
            toast.error(err?.message || "Could not publish listing.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="max-w-2xl pb-16">
            <h1 className="text-2xl font-bold tracking-tight text-slate-950">Post New Listing</h1>
            <p className="text-sm text-slate-500 mt-1">
                List an item, upload a flyer/poster ad, or post an island announcement in English or
                Dhivehi.
            </p>

            <form
                onSubmit={handleSubmit}
                className="mt-6 space-y-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6"
            >
                {/* Listing Type Toggle */}
                <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-2">
                        What are you posting?
                    </label>
                    <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                        <button
                            type="button"
                            onClick={() => setListingType("ITEM")}
                            className={`h-11 px-3 rounded-lg border text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap transition-colors duration-150 ${
                                listingType === "ITEM"
                                    ? "bg-emerald-50 border-emerald-600 text-emerald-900"
                                    : "border-slate-200 text-slate-600 hover:bg-slate-50"
                            }`}
                        >
                            <AppIcon
                                name="tag"
                                size={15}
                                color={listingType === "ITEM" ? "emeraldDark" : "slate"}
                            />
                            <span>Item for Sale</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setListingType("ANNOUNCEMENT")}
                            className={`h-11 px-3 rounded-lg border text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap transition-colors duration-150 ${
                                listingType === "ANNOUNCEMENT"
                                    ? "bg-amber-50 border-amber-500 text-amber-900"
                                    : "border-slate-200 text-slate-600 hover:bg-slate-50"
                            }`}
                        >
                            <AppIcon
                                name="megaphone"
                                size={15}
                                color={listingType === "ANNOUNCEMENT" ? "amberDark" : "slate"}
                            />
                            <span>Announcement</span>
                        </button>
                    </div>
                </div>

                {/* Poster-only toggle */}
                <label className="flex items-center gap-2.5 p-3 rounded-lg bg-slate-50 border border-slate-200/80 cursor-pointer text-xs sm:text-sm text-slate-700">
                    <input
                        type="checkbox"
                        checked={isPosterOnly}
                        onChange={(e) => setIsPosterOnly(e.target.checked)}
                        className="accent-emerald-700 size-4"
                    />
                    <AppIcon name="image" size={16} color="indigo" />
                    <span>
                        <strong>Poster / Advertising Image Only</strong> (price &amp; description
                        optional — full poster displayed without cropping)
                    </span>
                </label>

                {/* Photo / Poster Upload */}
                <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-2">
                        Upload Photos or Advertising Poster (up to 4)
                    </label>
                    <label className="flex flex-col items-center justify-center p-5 border-2 border-dashed border-slate-200 rounded-xl cursor-pointer hover:border-emerald-500 transition-colors duration-150 bg-slate-50/50">
                        {imagePreviews.length > 0 ? (
                            <>
                                <div className="flex flex-wrap items-center justify-center gap-2.5">
                                    {imagePreviews.map((src, i) => (
                                        <Image
                                            key={i}
                                            src={src}
                                            alt={`Uploaded preview ${i + 1}`}
                                            width={88}
                                            height={88}
                                            className="size-20 sm:size-22 rounded-lg object-contain bg-white border border-slate-200 p-1"
                                        />
                                    ))}
                                </div>
                                <span className="text-xs text-slate-500 mt-3">
                                    {imagePreviews.length} {imagePreviews.length === 1 ? "image" : "images"} selected — tap to change photos (max 4)
                                </span>
                            </>
                        ) : (
                            <>
                                <Image
                                    src={assets.upload_area}
                                    alt="Upload"
                                    width={60}
                                    height={40}
                                    className="opacity-80"
                                />
                                <span className="text-xs text-slate-600 mt-2">
                                    Tap to pick images or poster from your phone (max 5MB each)
                                </span>
                            </>
                        )}
                        <input
                            type="file"
                            accept="image/*"
                            multiple
                            onChange={handleImages}
                            hidden
                        />
                    </label>
                </div>

                {/* Title (English or Dhivehi) */}
                <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Title (English or Dhivehi) *
                    </label>
                    <input
                        type="text"
                        dir="auto"
                        required
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        placeholder={
                            listingType === "ANNOUNCEMENT"
                                ? "e.g. Fresh fish at harbor 4:30 PM / މިއަދު ހަވީރު ބަނދަރުން..."
                                : "e.g. Homemade Hedhikaa Platter / ބަޖިޔާ އަދި ގުޅަ"
                        }
                        className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm outline-none focus:border-emerald-600"
                    />
                </div>

                {/* Price & Category for ITEM */}
                {listingType === "ITEM" && (
                    <div className="grid sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                                Price in MVR {isPosterOnly ? "(Optional)" : "(Leave blank if on poster)"}
                            </label>
                            <input
                                type="number"
                                min="0"
                                value={form.price}
                                onChange={(e) => setForm({ ...form, price: e.target.value })}
                                placeholder="e.g. 150"
                                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm outline-none focus:border-emerald-600"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                                Category
                            </label>
                            <CustomSelect
                                size="lg"
                                ariaLabel="Listing Category"
                                value={form.category}
                                onChange={(e) => setForm({ ...form, category: e.target.value })}
                                options={ISLAND_CATEGORIES.filter((c) => c !== "Announcements")}
                                className="w-full"
                            />
                        </div>
                    </div>
                )}

                {/* Optional Description */}
                <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Description (Optional — English or Dhivehi)
                    </label>
                    <textarea
                        rows={4}
                        dir="auto"
                        value={form.description}
                        onChange={(e) => setForm({ ...form, description: e.target.value })}
                        placeholder="Add details, pickup time, or leave empty if everything is on the poster..."
                        className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm outline-none focus:border-emerald-600"
                    />
                </div>

                <button
                    type="submit"
                    disabled={submitting}
                    className="w-full sm:w-auto px-7 py-3 rounded-lg bg-emerald-700 hover:bg-emerald-800 active:scale-[0.98] text-white font-semibold text-sm transition-transform duration-150 disabled:opacity-60"
                >
                    {submitting ? "Publishing..." : "Publish"}
                </button>
            </form>
        </div>
    );
}
