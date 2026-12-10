import { NextResponse } from "next/server";
import * as webpush from "web-push";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { formatPriceMVR } from "@/lib/kanditheemu";

function configureVapid() {
    const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    const privateKey = process.env.VAPID_PRIVATE_KEY;
    const subject = process.env.VAPID_SUBJECT || "mailto:mhd.aaiikk@gmail.com";
    if (publicKey && privateKey) {
        webpush.setVapidDetails(subject, publicKey, privateKey);
        return true;
    }
    return false;
}

export async function POST(request) {
    try {
        const body = await request.json();
        const { productId, storeId, itemCode, buyerName, buyerMobile, wantsDelivery, note } =
            body || {};

        if (!productId || !storeId || !buyerName?.trim() || !buyerMobile?.trim()) {
            return NextResponse.json(
                { ok: false, error: "Please provide your name and mobile number." },
                { status: 400 }
            );
        }

        const cleanName = String(buyerName).trim().slice(0, 120);
        const cleanMobile = String(buyerMobile).trim().slice(0, 30);
        const cleanNote = note ? String(note).trim().slice(0, 300) : null;

        // If this is a real UUID product in Supabase, validate + persist + push
        const isUuid =
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(productId);

        if (!isUuid) {
            // Graceful fallback for local demo listings before real products are posted
            return NextResponse.json({
                ok: true,
                request: {
                    id: `req_${Date.now()}`,
                    productId,
                    storeId,
                    itemCode: itemCode || "KND-100",
                    buyerName: cleanName,
                    buyerMobile: cleanMobile,
                    wantsDelivery: Boolean(wantsDelivery),
                    note: cleanNote || "",
                    status: "NEW",
                    createdAt: new Date().toISOString(),
                },
                pushed: 0,
                message: "Request sent! The seller will contact you shortly.",
            });
        }

        const adminSupabase = createAdminSupabase();

        // Look up authoritative product & store server-side (never trust client price/storeId)
        const { data: product, error: prodErr } = await adminSupabase
            .from("products")
            .select("id, store_id, user_id, item_code, name, price, in_stock, listing_type, stores!inner(is_banned, offers_delivery)")
            .eq("id", productId)
            .single();

        if (prodErr || !product) {
            return NextResponse.json({ ok: false, error: "Listing not found." }, { status: 404 });
        }
        if (product.stores?.is_banned || !product.in_stock || product.listing_type !== "ITEM") {
            return NextResponse.json(
                { ok: false, error: "This item is no longer available for Buy Now." },
                { status: 400 }
            );
        }

        const finalDelivery = Boolean(product.stores?.offers_delivery && wantsDelivery);

        const { data: inserted, error: insertErr } = await adminSupabase
            .from("buy_now_requests")
            .insert({
                product_id: product.id,
                store_id: product.store_id,
                seller_user_id: product.user_id,
                item_code: product.item_code,
                product_name: product.name,
                price: product.price,
                buyer_name: cleanName,
                buyer_mobile: cleanMobile,
                wants_delivery: finalDelivery,
                note: cleanNote,
                status: "NEW",
            })
            .select()
            .single();

        if (insertErr) {
            return NextResponse.json({ ok: false, error: insertErr.message }, { status: 500 });
        }

        // Send Web Push notification to all of this seller's subscribed devices
        let pushedCount = 0;
        if (configureVapid()) {
            const { data: subs } = await adminSupabase
                .from("push_subscriptions")
                .select("id, endpoint, p256dh, auth")
                .eq("store_id", product.store_id);

            const title = product.price
                ? `New Order · ${formatPriceMVR(product.price)}`
                : `New Order${product.item_code ? ` · ${product.item_code}` : ""}`;
            const itemLine = product.item_code
                ? `${product.name} (${product.item_code})`
                : product.name;
            const fulfillment = finalDelivery ? "Delivery" : "Pickup";
            const compactNote = cleanNote ? cleanNote.replace(/\s+/g, " ") : "";
            const noteSnippet = compactNote
                ? ` — "${compactNote.length > 60 ? `${compactNote.slice(0, 57)}…` : compactNote}"`
                : "";

            const payload = JSON.stringify({
                title,
                body: `${itemLine}\n${cleanName} · ${fulfillment}${noteSnippet}`,
                tag: `order-${inserted.id}`,
                url: "/store/orders",
            });

            for (const sub of subs || []) {
                try {
                    await webpush.sendNotification(
                        {
                            endpoint: sub.endpoint,
                            keys: { p256dh: sub.p256dh, auth: sub.auth },
                        },
                        payload
                    );
                    pushedCount += 1;
                } catch (pushErr) {
                    // Clean up expired subscriptions automatically
                    if (pushErr?.statusCode === 404 || pushErr?.statusCode === 410) {
                        await adminSupabase.from("push_subscriptions").delete().eq("id", sub.id);
                    }
                }
            }
        }

        return NextResponse.json({
            ok: true,
            request: {
                id: inserted.id,
                productId: inserted.product_id,
                storeId: inserted.store_id,
                itemCode: inserted.item_code,
                productName: inserted.product_name,
                price: inserted.price,
                buyerName: inserted.buyer_name,
                buyerMobile: inserted.buyer_mobile,
                wantsDelivery: inserted.wants_delivery,
                note: inserted.note || "",
                status: inserted.status,
                createdAt: inserted.created_at,
            },
            pushed: pushedCount,
            message: "Request sent! The seller will contact you shortly.",
        });
    } catch {
        return NextResponse.json(
            { ok: false, error: "Could not submit Buy Now request." },
            { status: 500 }
        );
    }
}
