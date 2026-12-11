"use client";

import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { createClient } from "@/lib/supabase/client";
import { mapStoreFromDb, mapProductFromDb, mapBuyNowFromDb } from "@/lib/supabase/mappers";
import {
    setAuthUser,
    setStores,
    setBuyNowRequests,
    setCurrentSellerStoreId,
} from "@/lib/features/marketplace/marketplaceSlice";
import { setProduct } from "@/lib/features/product/productSlice";

export default function SupabaseDataSync() {
    const dispatch = useDispatch();

    useEffect(() => {
        const supabase = createClient();

        async function hydrateMarketplace(user) {
            try {
                const [{ data: storeRows }, { data: productRows }] = await Promise.all([
                    supabase.from("stores").select("*").order("created_at", { ascending: false }),
                    supabase.from("products").select("*").order("created_at", { ascending: false }),
                ]);

                const mappedStores = Array.isArray(storeRows)
                    ? storeRows.map(mapStoreFromDb)
                    : [];
                dispatch(setStores(mappedStores));

                const storeMap = new Map(mappedStores.map((s) => [s.id, s]));
                const mappedProducts = Array.isArray(productRows)
                    ? productRows.map((p) => mapProductFromDb(p, storeMap))
                    : [];
                dispatch(setProduct(mappedProducts));

                if (user) {
                    const myStore = mappedStores.find((s) => s.userId === user.id);
                    dispatch(setCurrentSellerStoreId(myStore ? myStore.id : null));
                } else {
                    dispatch(setCurrentSellerStoreId(null));
                }

                if (user) {
                    const { data: reqRows } = await supabase
                        .from("buy_now_requests")
                        .select("*")
                        .order("created_at", { ascending: false });
                    if (Array.isArray(reqRows)) {
                        dispatch(setBuyNowRequests(reqRows.map(mapBuyNowFromDb)));
                    }
                }
            } catch {
                // Keep graceful fallback state if offline
            }
        }

        // Restore session immediately from cookie so sellers stay signed in across deploys & PWA relaunches
        supabase.auth.getSession().then(({ data }) => {
            const sessionUser = data?.session?.user
                ? {
                      id: data.session.user.id,
                      email: data.session.user.email,
                      emailConfirmedAt: data.session.user.email_confirmed_at,
                  }
                : null;
            if (sessionUser) {
                dispatch(setAuthUser(sessionUser));
                hydrateMarketplace(sessionUser);
            } else {
                supabase.auth.getUser().then(({ data: userData }) => {
                    const user = userData?.user
                        ? {
                              id: userData.user.id,
                              email: userData.user.email,
                              emailConfirmedAt: userData.user.email_confirmed_at,
                          }
                        : null;
                    dispatch(setAuthUser(user));
                    hydrateMarketplace(user);
                });
            }
        });

        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange((_event, session) => {
            const u = session?.user
                ? {
                      id: session.user.id,
                      email: session.user.email,
                      emailConfirmedAt: session.user.email_confirmed_at,
                  }
                : null;
            dispatch(setAuthUser(u));
            hydrateMarketplace(u);
        });

        return () => subscription.unsubscribe();
    }, [dispatch]);

    return null;
}
