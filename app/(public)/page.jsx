"use client";

import Hero from "@/components/Hero";
import AnnouncementsStrip from "@/components/AnnouncementsStrip";
import LatestProducts from "@/components/LatestProducts";
import OurSpecs from "@/components/OurSpec";

export default function Home() {
    return (
        <div>
            <Hero />
            <AnnouncementsStrip />
            <LatestProducts />
            <OurSpecs />
        </div>
    );
}
