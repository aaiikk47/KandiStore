"use client";

import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";
import { createClient } from "@/lib/supabase/client";
import { formatTimeAgo } from "@/lib/kanditheemu";
import AppIcon from "@/components/AppIcon";

export default function SellerReviews({
    storeId,
    storeName,
    storeUserId,
    productId = null,
    manageOnly = false,
}) {
    const authUser = useSelector((state) => state.marketplace.authUser);

    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [rating, setRating] = useState(5);
    const [hoverRating, setHoverRating] = useState(0);
    const [reviewerName, setReviewerName] = useState("");
    const [comment, setComment] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [deletingId, setDeletingId] = useState(null);

    const isUuid =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(storeId || "");
    const isOwnStore = Boolean(authUser && storeUserId && authUser.id === storeUserId);

    useEffect(() => {
        if (!isUuid) {
            setLoading(false);
            return;
        }
        let cancelled = false;
        const supabase = createClient();
        supabase
            .from("seller_reviews")
            .select("*")
            .eq("store_id", storeId)
            .order("created_at", { ascending: false })
            .limit(50)
            .then(({ data }) => {
                if (!cancelled && Array.isArray(data)) {
                    setReviews(data);
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [storeId, isUuid]);

    const averageRating =
        reviews.length > 0
            ? (reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) / reviews.length).toFixed(
                  1
              )
            : null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!isUuid) {
            toast.error("Reviews are only available on live seller profiles.");
            return;
        }
        if (!reviewerName.trim()) {
            toast.error("Please enter your name.");
            return;
        }
        if (rating < 1 || rating > 5) {
            toast.error("Please choose a 1 to 5 star rating.");
            return;
        }

        setSubmitting(true);
        try {
            const supabase = createClient();
            const isProductUuid =
                /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
                    productId || ""
                );

            const { data, error } = await supabase
                .from("seller_reviews")
                .insert({
                    store_id: storeId,
                    product_id: isProductUuid ? productId : null,
                    reviewer_user_id: authUser?.id || null,
                    reviewer_name: reviewerName.trim().slice(0, 80),
                    rating,
                    comment: comment.trim().slice(0, 600) || null,
                })
                .select()
                .single();

            if (error) {
                toast.error(error.message);
                return;
            }

            setReviews((prev) => [data, ...prev]);
            setReviewerName("");
            setComment("");
            setRating(5);
            toast.success("Thanks for rating this seller!");
        } finally {
            setSubmitting(false);
        }
    };

    const handleDeleteReview = async (reviewId) => {
        if (!reviewId || deletingId) return;
        setDeletingId(reviewId);
        try {
            const supabase = createClient();
            const { error } = await supabase
                .from("seller_reviews")
                .delete()
                .eq("id", reviewId);

            if (error) {
                toast.error(error.message);
                return;
            }
            setReviews((prev) => prev.filter((r) => r.id !== reviewId));
            toast.success("Review deleted.");
        } finally {
            setDeletingId(null);
        }
    };

    const activeStars = hoverRating || rating;

    return (
        <section className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <h2 className="text-lg sm:text-xl font-bold text-slate-950">
                        Seller Reviews &amp; Ratings
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                        Feedback from buyers for <strong className="text-slate-700">{storeName}</strong>
                    </p>
                </div>

                {averageRating && (
                    <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200/80 self-start">
                        <AppIcon name="star-filled" size={18} color="amber" />
                        <span className="text-base font-bold text-slate-900">{averageRating}</span>
                        <span className="text-xs text-slate-500">
                            ({reviews.length} {reviews.length === 1 ? "review" : "reviews"})
                        </span>
                    </div>
                )}
            </div>

            <div className={manageOnly ? "space-y-3" : "grid lg:grid-cols-12 gap-6 items-start"}>
                {/* Leave a Review Form */}
                {!manageOnly && (
                    <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5">
                    <h3 className="font-semibold text-slate-900 text-sm mb-3">
                        Rate {storeName}
                    </h3>

                    {isOwnStore ? (
                        <p className="text-xs text-slate-500">
                            You cannot leave a review on your own seller profile.
                        </p>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-3.5">
                            <div>
                                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                                    Your Rating *
                                </label>
                                <div
                                    className="inline-flex items-center gap-1"
                                    onMouseLeave={() => setHoverRating(0)}
                                >
                                    {[1, 2, 3, 4, 5].map((star) => (
                                        <button
                                            key={star}
                                            type="button"
                                            aria-label={`Rate ${star} out of 5 stars`}
                                            onMouseEnter={() => setHoverRating(star)}
                                            onClick={() => setRating(star)}
                                            className="p-1 rounded hover:bg-amber-50 transition-colors"
                                        >
                                            <AppIcon
                                                name={star <= activeStars ? "star-filled" : "star"}
                                                size={24}
                                                color={star <= activeStars ? "amber" : "light"}
                                            />
                                        </button>
                                    ))}
                                    <span className="text-xs font-semibold text-slate-600 ml-2">
                                        {activeStars} / 5
                                    </span>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-slate-600 mb-1">
                                    Your Name *
                                </label>
                                <input
                                    type="text"
                                    autoComplete="name"
                                    dir="auto"
                                    required
                                    maxLength={80}
                                    value={reviewerName}
                                    onChange={(e) => setReviewerName(e.target.value)}
                                    placeholder="e.g. Mariyam / Ahmed"
                                    className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm outline-none focus:border-emerald-600"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-slate-600 mb-1">
                                    Review (Optional)
                                </label>
                                <textarea
                                    rows={3}
                                    dir="auto"
                                    maxLength={600}
                                    value={comment}
                                    onChange={(e) => setComment(e.target.value)}
                                    placeholder="Share your experience with this seller..."
                                    className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm outline-none focus:border-emerald-600"
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={submitting}
                                className="w-full py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 active:scale-[0.98] text-white text-sm font-semibold transition-transform duration-150 disabled:opacity-60"
                            >
                                {submitting ? "Submitting..." : "Submit Review"}
                            </button>
                        </form>
                    )}
                    </div>
                )}

                {/* Reviews List */}
                <div className={manageOnly ? "space-y-3" : "lg:col-span-7 space-y-3"}>
                    {loading ? (
                        <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-400">
                            Loading reviews...
                        </div>
                    ) : reviews.length === 0 ? (
                        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
                            <p className="text-sm text-slate-500">
                                {manageOnly
                                    ? "No customer reviews yet."
                                    : `No reviews yet. Be the first to rate ${storeName}!`}
                            </p>
                        </div>
                    ) : (
                        reviews.map((rev) => {
                            const canDelete = Boolean(
                                isOwnStore ||
                                    (authUser && rev.reviewer_user_id === authUser.id)
                            );
                            return (
                                <div
                                    key={rev.id}
                                    className="bg-white border border-slate-200 rounded-xl p-4 space-y-1.5"
                                >
                                    <div className="flex items-center justify-between gap-2 flex-wrap">
                                        <div className="flex items-center gap-2">
                                            <span className="font-semibold text-sm text-slate-900">
                                                {rev.reviewer_name}
                                            </span>
                                            <div className="inline-flex items-center gap-0.5">
                                                {[1, 2, 3, 4, 5].map((s) => (
                                                    <AppIcon
                                                        key={s}
                                                        name={
                                                            s <= rev.rating
                                                                ? "star-filled"
                                                                : "star"
                                                        }
                                                        size={14}
                                                        color={
                                                            s <= rev.rating ? "amber" : "light"
                                                        }
                                                    />
                                                ))}
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className="text-[11px] text-slate-400">
                                                {formatTimeAgo(rev.created_at)}
                                            </span>
                                            {canDelete && (
                                                <button
                                                    type="button"
                                                    disabled={deletingId === rev.id}
                                                    onClick={() => handleDeleteReview(rev.id)}
                                                    aria-label={`Delete review by ${rev.reviewer_name}`}
                                                    title="Delete review"
                                                    className="p-1.5 rounded-lg hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors disabled:opacity-50"
                                                >
                                                    <AppIcon name="trash" size={14} color="rose" />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                    {rev.comment && (
                                        <p
                                            dir="auto"
                                            className="text-sm text-slate-600 leading-relaxed"
                                        >
                                            {rev.comment}
                                        </p>
                                    )}
                                </div>
                            );
                        })
                    )}
                </div>
            </div>
        </section>
    );
}
