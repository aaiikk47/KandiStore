import { createSlice } from "@reduxjs/toolkit";

const marketplaceSlice = createSlice({
    name: "marketplace",
    initialState: {
        stores: [],
        currentSellerStoreId: null,
        buyNowRequests: [],
        authUser: null,
        authLoaded: false,
        usingLiveDb: false,
    },
    reducers: {
        setAuthUser: (state, action) => {
            state.authUser = action.payload;
            state.authLoaded = true;
        },
        setStores: (state, action) => {
            state.stores = action.payload;
            state.usingLiveDb = true;
        },
        setBuyNowRequests: (state, action) => {
            state.buyNowRequests = action.payload;
        },
        addStore: (state, action) => {
            state.stores = [
                action.payload,
                ...state.stores.filter((s) => s.id !== action.payload.id),
            ];
            state.currentSellerStoreId = action.payload.id;
        },
        updateStore: (state, action) => {
            const idx = state.stores.findIndex((s) => s.id === action.payload.id);
            if (idx !== -1) {
                state.stores[idx] = { ...state.stores[idx], ...action.payload };
            }
        },
        removeStore: (state, action) => {
            state.stores = state.stores.filter((s) => s.id !== action.payload);
            if (state.currentSellerStoreId === action.payload) {
                state.currentSellerStoreId = null;
            }
        },
        toggleBanStore: (state, action) => {
            const { storeId, isBanned, reason } = action.payload;
            const store = state.stores.find((s) => s.id === storeId);
            if (store) {
                const nextBanned = typeof isBanned === "boolean" ? isBanned : !store.isBanned;
                store.isBanned = nextBanned;
                store.isActive = !nextBanned;
                store.status = nextBanned ? "banned" : "active";
                store.bannedReason = nextBanned ? reason || "Violated KandiStore community rules" : null;
            }
        },
        incrementStoreTotalListings: (state, action) => {
            const storeId = action.payload;
            const store = state.stores.find((s) => s.id === storeId);
            if (store) {
                store.totalListingsEver = Number(store.totalListingsEver || 0) + 1;
            }
        },
        setCurrentSellerStoreId: (state, action) => {
            state.currentSellerStoreId = action.payload;
        },
        addBuyNowRequest: (state, action) => {
            state.buyNowRequests.unshift(action.payload);
        },
        updateBuyNowStatus: (state, action) => {
            const { requestId, status } = action.payload;
            const req = state.buyNowRequests.find((r) => r.id === requestId);
            if (req) {
                req.status = status;
            }
        },
        setStoreFollowerCount: (state, action) => {
            const { storeId, followerCount } = action.payload;
            const store = state.stores.find((s) => s.id === storeId);
            if (store && typeof followerCount === "number") {
                store.followerCount = Math.max(0, followerCount);
            }
        },
    },
});

export const {
    setAuthUser,
    setStores,
    setBuyNowRequests,
    addStore,
    updateStore,
    removeStore,
    toggleBanStore,
    incrementStoreTotalListings,
    setCurrentSellerStoreId,
    addBuyNowRequest,
    updateBuyNowStatus,
    setStoreFollowerCount,
} = marketplaceSlice.actions;

export default marketplaceSlice.reducer;
