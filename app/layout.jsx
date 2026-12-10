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
    icons: {
        icon: [
            { url: "/favicon.ico", sizes: "any" },
            { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
            { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
            { url: "/android-chrome-192x192.png", sizes: "192x192", type: "image/png" },
        ],
        shortcut: "/favicon.ico",
        apple: [
            { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
            { url: "/apple-touch-icon-167x167.png", sizes: "167x167", type: "image/png" },
            { url: "/apple-touch-icon-152x152.png", sizes: "152x152", type: "image/png" },
        ],
    },
    appleWebApp: {
        capable: true,
        statusBarStyle: "default",
        title: "KandiStore",
    },
};

export const viewport = {
    width: "device-width",
    initialScale: 1,
    viewportFit: "cover",
    themeColor: "#ffffff",
};

export default function RootLayout({ children }) {
    return (
        <html lang="en" suppressHydrationWarning>
            <head>
                <script
                    dangerouslySetInnerHTML={{
                        __html: `(function(){try{var t=localStorage.getItem('kandistore_theme');if(t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches)){document.documentElement.classList.add('dark');}}catch(e){}})();`,
                    }}
                />
                <link rel="preconnect" href="https://fonts.googleapis.com" />
                <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
                <link
                    href="https://fonts.googleapis.com/css2?family=Noto+Sans+Thaana:wght@400;500;600;700&family=Outfit:wght@400;500;600;700&display=swap"
                    rel="stylesheet"
                />
            </head>
            <body className="font-sans antialiased bg-white text-slate-800">
                <div
                    aria-hidden="true"
                    className="fixed top-0 inset-x-0 z-50 pointer-events-none bg-white"
                    style={{ height: "var(--pwa-top-offset)" }}
                />
                <StoreProvider>
                    <SupabaseDataSync />
                    <PwaRegister />
                    <Toaster
                        position="top-center"
                        containerStyle={{ top: "calc(var(--pwa-top-offset) + 12px)" }}
                    />
                    {children}
                </StoreProvider>
            </body>
        </html>
    );
}
