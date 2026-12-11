import { assets } from "@/assets/assets";

export function mapStoreFromDb(row) {
    if (!row) return null;
    return {
        id: row.id,
        userId: row.user_id,
        name: row.name,
        username: row.username,
        businessType: row.business_type || "INDIVIDUAL",
        description: row.description || "",
        address: row.address || "Kanditheemu, Shaviyani Atoll",
        contact: row.contact || "",
        email: row.email || "",
        logo: row.logo || "/logo-website-256.png",
        bmlAccountName: row.bml_account_name || "",
        bmlAccountNumber: row.bml_account_number || "",
        mibAccountName: row.mib_account_name || "",
        mibAccountNumber: row.mib_account_number || "",
        acceptsCash: Boolean(row.accepts_cash),
        offersDelivery: Boolean(row.offers_delivery),
        deliveryNote: row.delivery_note || "",
        isActive: Boolean(row.is_active),
        isBanned: Boolean(row.is_banned),
        bannedReason: row.banned_reason || null,
        followerCount: Number(row.follower_count ?? 0),
        totalListingsEver: Number(row.total_listings_ever ?? 0),
        status: row.is_banned ? "banned" : "active",
        createdAt: row.created_at,
        updatedAt: row.updated_at,
    };
}

export function mapProductFromDb(row, storeMap = new Map()) {
    if (!row) return null;
    const store = storeMap.get(row.store_id) || (row.stores ? mapStoreFromDb(row.stores) : null);
    return {
        id: row.id,
        storeId: row.store_id,
        userId: row.user_id,
        itemCode: row.item_code,
        listingType: row.listing_type || "ITEM",
        name: row.name,
        description: row.description || "",
        price: row.price !== null && row.price !== undefined ? Number(row.price) : null,
        mrp: row.mrp !== null && row.mrp !== undefined ? Number(row.mrp) : null,
        images: Array.isArray(row.images) ? row.images.filter(Boolean) : [],
        category: row.category || "Homemade Food & Hedhikaa",
        inStock: Boolean(row.in_stock),
        isHidden: Boolean(row.is_hidden),
        isPosterOnly: Boolean(row.is_poster_only),
        store,
        rating: [],
        createdAt: row.created_at,
        updatedAt: row.updated_at,
    };
}

export function mapBuyNowFromDb(row) {
    if (!row) return null;
    return {
        id: row.id,
        productId: row.product_id,
        storeId: row.store_id,
        sellerUserId: row.seller_user_id,
        itemCode: row.item_code,
        productName: row.product_name,
        price: row.price !== null && row.price !== undefined ? Number(row.price) : null,
        buyerName: row.buyer_name,
        buyerMobile: row.buyer_mobile,
        wantsDelivery: Boolean(row.wants_delivery),
        note: row.note || "",
        status: row.status || "NEW",
        createdAt: row.created_at,
        updatedAt: row.updated_at,
    };
}
