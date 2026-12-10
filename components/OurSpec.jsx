"use client";

import React from "react";
import Title from "./Title";
import { ourSpecsData } from "@/assets/assets";
import AppIcon from "./AppIcon";

const OurSpecs = () => {
    return (
        <section className="px-4 sm:px-6 my-16 max-w-7xl mx-auto">
            <Title
                visibleButton={false}
                title="Why KandiStore"
                description="Built specifically for island residents, home businesses, local shops, and restaurants — completely free."
            />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-10">
                {ourSpecsData.map((spec, index) => (
                    <div
                        key={index}
                        className="p-6 rounded-xl border border-slate-200/90 bg-[#F6F9FF] flex flex-col items-start gap-3"
                    >
                        <div className="size-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center">
                            <AppIcon name={spec.iconName} size={20} color="emerald" />
                        </div>
                        <h3 className="text-slate-950 font-semibold text-base">{spec.title}</h3>
                        <p className="text-sm text-slate-600 leading-relaxed">{spec.description}</p>
                    </div>
                ))}
            </div>
        </section>
    );
};

export default OurSpecs;
