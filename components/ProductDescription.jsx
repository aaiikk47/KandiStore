"use client";

const ProductDescription = ({ product }) => {
    return (
        <div className="my-10 text-sm text-slate-600">
            <div className="border-b border-slate-200 mb-5 max-w-2xl">
                <h2 className="inline-block border-b-2 border-emerald-600 text-slate-900 font-semibold px-1 pb-2.5 text-sm sm:text-base">
                    Description
                </h2>
            </div>

            <p dir="auto" className="max-w-2xl leading-relaxed whitespace-pre-line">
                {product.description ||
                    "No extra text description — please view the poster image above or message the seller on Viber."}
            </p>
        </div>
    );
};

export default ProductDescription;
