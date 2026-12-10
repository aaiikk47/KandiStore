import Link from "next/link";

const Footer = () => {
    return (
        <footer className="bg-[#F6F9FF] border-t border-slate-200/80 mt-16 px-4 sm:px-6">
            <div className="max-w-7xl mx-auto py-10 flex flex-col md:flex-row items-start justify-between gap-8 text-slate-600">
                <div className="max-w-md">
                    <Link href="/" className="inline-flex items-center gap-2.5">
                        <img
                            src="/logo-website-256.png"
                            alt="KandiStore"
                            width={36}
                            height={36}
                            className="size-9 object-contain shrink-0"
                        />
                        <div>
                            <span className="text-2xl font-bold text-slate-900 leading-none block">
                                Kandi<span className="text-emerald-600">Store</span>
                            </span>
                            <span className="text-xs font-medium text-emerald-700 mt-0.5 block">
                                Buy &amp; Sell Kanditheemu
                            </span>
                        </div>
                    </Link>
                    <p className="mt-3 text-sm leading-relaxed text-slate-500">
                        A 100% free digital marketplace for Kanditheemu, Shaviyani Atoll. Built so
                        residents, home kitchens, shops, and restaurants can list items, flyers, and
                        announcements without getting buried in Viber chat.
                    </p>
                </div>

                <div className="flex flex-wrap gap-10 text-sm">
                    <div>
                        <h3 className="font-semibold text-slate-800 mb-3">Marketplace</h3>
                        <ul className="space-y-2 text-slate-500">
                            <li><Link href="/shop" className="hover:text-emerald-600">Browse All</Link></li>
                            <li><Link href="/shop?type=ANNOUNCEMENT" className="hover:text-emerald-600">Announcements</Link></li>
                            <li><Link href="/create-store" className="hover:text-emerald-600">Become a Seller (Free)</Link></li>
                        </ul>
                    </div>
                    <div>
                        <h3 className="font-semibold text-slate-800 mb-3">Sellers</h3>
                        <ul className="space-y-2 text-slate-500">
                            <li><Link href="/store" className="hover:text-emerald-600">Seller Dashboard</Link></li>
                            <li><Link href="/store/add-product" className="hover:text-emerald-600">Post an Item</Link></li>
                        </ul>
                    </div>
                </div>
            </div>
            <p className="max-w-7xl mx-auto py-4 text-xs text-slate-400 border-t border-slate-100">
                KandiStore — Buy &amp; Sell Kanditheemu. Free Community Platform for Sh. Kanditheemu, Maldives.
            </p>
        </footer>
    );
};

export default Footer;
