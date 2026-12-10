-- 1. Add is_hidden column to products so sellers can hide/unhide listings without deleting them
ALTER TABLE public.products
    ADD COLUMN IF NOT EXISTS is_hidden boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_products_store_hidden
    ON public.products (store_id, is_hidden);

-- Update SELECT policies on products so hidden items are invisible to public buyers
-- while remaining visible to their owner and Master Admins
DROP POLICY IF EXISTS "Anon can view listings from non-banned stores" ON public.products;
CREATE POLICY "Anon can view listings from non-banned stores"
    ON public.products FOR SELECT
    TO anon
    USING (
        is_hidden = false
        AND EXISTS (
            SELECT 1 FROM public.stores s
            WHERE s.id = products.store_id AND s.is_banned = false
        )
    );

DROP POLICY IF EXISTS "Authenticated can view public, own, or admin listings" ON public.products;
CREATE POLICY "Authenticated can view public, own, or admin listings"
    ON public.products FOR SELECT
    TO authenticated
    USING (
        (
            is_hidden = false
            AND EXISTS (
                SELECT 1 FROM public.stores s
                WHERE s.id = products.store_id AND s.is_banned = false
            )
        )
        OR (SELECT auth.uid()) = user_id
        OR private.is_master_admin()
    );

-- 2. Seller Reviews & 5-Star Ratings table
CREATE TABLE IF NOT EXISTS public.seller_reviews (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
    product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
    reviewer_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
    reviewer_name text NOT NULL CHECK (char_length(trim(reviewer_name)) BETWEEN 1 AND 80),
    rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment text CHECK (comment IS NULL OR char_length(comment) <= 600),
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_seller_reviews_store_created
    ON public.seller_reviews (store_id, created_at DESC);

ALTER TABLE public.seller_reviews ENABLE ROW LEVEL SECURITY;

-- Anyone (anon) can read reviews for non-banned stores
CREATE POLICY "Anon can view reviews for non-banned stores"
    ON public.seller_reviews FOR SELECT
    TO anon
    USING (
        EXISTS (
            SELECT 1 FROM public.stores s
            WHERE s.id = seller_reviews.store_id AND s.is_banned = false
        )
    );

-- Authenticated users can read reviews for non-banned stores (or own store / admin)
CREATE POLICY "Authenticated can view reviews for non-banned stores"
    ON public.seller_reviews FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.stores s
            WHERE s.id = seller_reviews.store_id AND s.is_banned = false
        )
        OR private.is_master_admin()
    );

-- Anyone (anon) can submit a review for a non-banned store (with null reviewer_user_id)
CREATE POLICY "Anon can create seller reviews"
    ON public.seller_reviews FOR INSERT
    TO anon
    WITH CHECK (
        reviewer_user_id IS NULL
        AND rating BETWEEN 1 AND 5
        AND EXISTS (
            SELECT 1 FROM public.stores s
            WHERE s.id = seller_reviews.store_id AND s.is_banned = false
        )
    );

-- Authenticated buyers can submit a review for a non-banned store (cannot review own store)
CREATE POLICY "Authenticated can create seller reviews"
    ON public.seller_reviews FOR INSERT
    TO authenticated
    WITH CHECK (
        (reviewer_user_id IS NULL OR reviewer_user_id = (SELECT auth.uid()))
        AND rating BETWEEN 1 AND 5
        AND EXISTS (
            SELECT 1 FROM public.stores s
            WHERE s.id = seller_reviews.store_id
              AND s.is_banned = false
              AND s.user_id <> (SELECT auth.uid())
        )
    );

-- Reviewer or Master Admin can delete a review
CREATE POLICY "Owner or admin can delete seller reviews"
    ON public.seller_reviews FOR DELETE
    TO authenticated
    USING (
        reviewer_user_id = (SELECT auth.uid())
        OR private.is_master_admin()
    );
