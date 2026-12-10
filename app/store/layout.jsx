import StoreLayout from "@/components/store/StoreLayout";

export const metadata = {
    title: "KandiStore — Seller Dashboard",
    description: "Manage your Kanditheemu listings, stock status, and Buy Now orders.",
};

export default function SellerRootLayout({ children }) {
    return <StoreLayout>{children}</StoreLayout>;
}
