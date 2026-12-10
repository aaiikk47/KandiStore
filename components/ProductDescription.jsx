"use client";

import { StarIcon } from "lucide-react";
import Image from "next/image";
import { useState } from "react";

const ProductDescription = ({ product }) => {
    const [selectedTab, setSelectedTab] = useState("Description");
    const ratings = product.rating || [];

    return (
        <div className="my-12 text-sm text-slate-600">
            <div className="flex border-b border-slate-200 mb-6 max-w-2xl">
                {["Description", `Reviews (${ratings.length})`].map((tab, index) => {
                    const key = index === 0 ? "Description" : "Reviews";
                    return (
                        <button
                            type="button"
                            className={`${
                                key === selectedTab
                                    ? "border-b-2 border-emerald-600 text-slate-900 font-semibold"
                                    : "text-slate-400"
                            } px-4 py-2 font-medium`}
                            key={key}
                            onClick={() => setSelectedTab(key)}
                        >
                            {tab}
                        </button>
                    );
                })}
            </div>

            {selectedTab === "Description" && (
                <p dir="auto" className="max-w-2xl leading-relaxed whitespace-pre-line">
                    {product.description ||
                        "No extra text description — please view the poster image above or message the seller on Viber."}
                </p>
            )}

            {selectedTab === "Reviews" && (
                <div className="flex flex-col gap-5 mt-6">
                    {ratings.length === 0 ? (
                        <p className="text-slate-400">No reviews yet for this listing.</p>
                    ) : (
                        ratings.map((item, index) => (
                            <div key={index} className="flex gap-4 pb-5 border-b border-slate-100">
                                <Image
                                    src={item.user.image}
                                    alt={item.user.name}
                                    className="size-10 rounded-full object-cover shrink-0"
                                    width={40}
                                    height={40}
                                />
                                <div>
                                    <div className="flex items-center">
                                        {Array(5)
                                            .fill("")
                                            .map((_, idx) => (
                                                <StarIcon
                                                    key={idx}
                                                    size={15}
                                                    className="text-transparent"
                                                    fill={item.rating >= idx + 1 ? "#059669" : "#D1D5DB"}
                                                />
                                            ))}
                                    </div>
                                    <p dir="auto" className="text-sm max-w-lg my-2 text-slate-700">
                                        {item.review}
                                    </p>
                                    <p className="font-medium text-slate-800 text-xs">
                                        {item.user.name} ·{" "}
                                        <span className="font-normal text-slate-400">
                                            {new Date(item.createdAt).toDateString()}
                                        </span>
                                    </p>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            )}
        </div>
    );
};

export default ProductDescription;
