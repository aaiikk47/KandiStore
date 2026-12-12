'use client'
import Banner from "@/components/Banner";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import AnalyticsTracker from "@/components/AnalyticsTracker";

export default function PublicLayout({ children }) {

    return (
        <>
            <AnalyticsTracker />
            <Banner />
            <Navbar />
            {children}
            <Footer />
        </>
    );
}
