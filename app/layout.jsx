import { Toaster } from "react-hot-toast";
import StoreProvider from "@/app/StoreProvider";
import PwaRegister from "@/components/PwaRegister";
import SupabaseDataSync from "@/components/SupabaseDataSync";
import "./globals.css";

export const metadata = {
    title: "KandiStore — Buy & Sell Kanditheemu",
    description:
        "Buy & Sell Kanditheemu. Search by name, Dhivehi, or Item Code (KND-101) — free for residents, home kitchens, shops, and restaurants.",
    manifest: "/manifest.json",
    appleWebApp: {
        capable: true,
        statusBarStyle: "default",
        title: "KandiStore",
    },
};

export const viewport = {
    themeColor: "#059669",
};

export default function RootLayout({ children }) {
    return (
        <html lang="en">
            <head>
                <link rel="preconnect" href="https://fonts.googleapis.com" />
                <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
                <link
                    href="https://fonts.googleapis.com/css2?family=Noto+Sans+Thaana:wght@400;500;600;700&family=Outfit:wght@400;500;600;700&display=swap"
                    rel="stylesheet"
                />
            </head>
            <body className="font-sans antialiased bg-white text-slate-800">
                <StoreProvider>
                    <SupabaseDataSync />
                    <PwaRegister />
                    <Toaster position="top-center" />
                    {children}
                </StoreProvider>
            </body>
        </html>
    );
}
