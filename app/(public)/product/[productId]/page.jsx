import ProductPageClient from "@/components/ProductPageClient";
import { createServerSupabase } from "@/lib/supabase/server";
import { mapProductFromDb } from "@/lib/supabase/mappers";
import { productDummyData } from "@/assets/assets";
import { formatPriceMVR } from "@/lib/kanditheemu";

async function getProductForMetadata(productId) {
    const isUuid =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(productId || "");

    if (isUuid && process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
        try {
            const supabase = await createServerSupabase();
            const { data } = await supabase
                .from("products")
                .select("*, stores(*)")
                .eq("id", productId)
                .maybeSingle();

            if (data) {
                return mapProductFromDb(data);
            }
        } catch {
            // Fall through to demo lookup
        }
    }

    return productDummyData.find((p) => p.id === productId) || null;
}

export async function generateMetadata({ params }) {
    const { productId } = await params;
    const product = await getProductForMetadata(productId);

    if (!product) {
        return {
            title: "Listing — KandiStore",
            description: "Buy & Sell Kanditheemu on KandiStore.",
        };
    }

    const priceLabel =
        product.listingType === "ANNOUNCEMENT"
            ? "Island Announcement"
            : formatPriceMVR(product.price);

    const title = `${product.name} (${product.itemCode}) — ${priceLabel} | KandiStore`;
    const desc = product.description
        ? `${priceLabel} · Code: ${product.itemCode} · ${product.description.slice(0, 140)}`
        : `${priceLabel} · Code: ${product.itemCode} · Buy & Sell Kanditheemu on KandiStore.`;

    const firstImg = product.images?.[0];
    const imageUrl = typeof firstImg === "string" ? firstImg : firstImg?.src;

    return {
        title,
        description: desc,
        openGraph: {
            title,
            description: desc,
            type: "website",
            siteName: "KandiStore — Buy & Sell Kanditheemu",
            ...(imageUrl ? { images: [{ url: imageUrl, alt: product.name }] } : {}),
        },
        twitter: {
            card: "summary_large_image",
            title,
            description: desc,
            ...(imageUrl ? { images: [imageUrl] } : {}),
        },
    };
}

export default async function ProductPage({ params }) {
    const { productId } = await params;
    const initialProduct = await getProductForMetadata(productId);

    // Only pass serializable DB product as initialProduct (demo static imports stay in Redux)
    const isUuid =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(productId || "");

    return (
        <ProductPageClient
            productId={productId}
            initialProduct={isUuid ? initialProduct : null}
        />
    );
}
