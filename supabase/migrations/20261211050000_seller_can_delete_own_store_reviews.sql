-- Allow store owners to delete reviews on their own store (in addition to reviewers and Master Admins)
DROP POLICY IF EXISTS "Owner or admin can delete seller reviews" ON public.seller_reviews;

CREATE POLICY "Reviewer, store owner, or admin can delete seller reviews"
    ON public.seller_reviews FOR DELETE
    TO authenticated
    USING (
        reviewer_user_id = (SELECT auth.uid())
        OR EXISTS (
            SELECT 1 FROM public.stores s
            WHERE s.id = seller_reviews.store_id
              AND s.user_id = (SELECT auth.uid())
        )
        OR private.is_master_admin()
    );
