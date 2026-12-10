"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";
import { createClient } from "@/lib/supabase/client";
import {
    setAuthUser,
    setCurrentSellerStoreId,
} from "@/lib/features/marketplace/marketplaceSlice";
import AppIcon from "./AppIcon";
import ThemeToggle from "./ThemeToggle";

const Navbar = () => {
    const router = useRouter();
    const dispatch = useDispatch();
    const pathname = usePathname();
    const isHome = pathname === "/";
    const authUser = useSelector((state) => state.marketplace.authUser);
    const [search, setSearch] = useState("");
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const handleSignOut = async () => {
        const supabase = createClient();
        await supabase.auth.signOut();
        dispatch(setAuthUser(null));
        dispatch(setCurrentSellerStoreId(null));
        setMobileMenuOpen(false);
        toast.success("Signed out.");
        router.push("/");
    };

    const handleSearch = (e) => {
        e.preventDefault();
        setMobileMenuOpen(false);
        if (!search.trim()) {
            router.push("/shop");
            return;
        }
        router.push(`/shop?search=${encodeURIComponent(search.trim())}`);
    };

    return (
        <nav className="sticky top-[var(--pwa-top-offset)] z-40 bg-white/95 backdrop-blur border-b border-slate-200/90">
            <div className="mx-4 sm:mx-6">
                <div className="flex items-center justify-between gap-3 max-w-7xl mx-auto py-3">
                    <Link href="/" className="flex items-center gap-2.5 shrink-0">
                        <img
                            src="/logo-website-256.png"
                            alt="KandiStore"
                            width={38}
                            height={38}
                            className="size-9.5 object-contain shrink-0"
                        />
                        <div className="leading-tight">
                            <p className="text-[17px] font-semibold tracking-tight text-slate-950">
                                Kandi<span className="text-emerald-600">Store</span>
                            </p>
                            <p className="text-[11px] text-slate-500 -mt-0.5">Buy &amp; Sell Kanditheemu</p>
                        </div>
                    </Link>

                    {/* Desktop Search with Search button on the right */}
                    {!isHome && (
                        <form
                            onSubmit={handleSearch}
                            className="hidden lg:flex items-center flex-1 max-w-md text-sm gap-2 bg-slate-100/90 border border-slate-200/80 pl-3.5 pr-1.5 py-1.5 rounded-lg focus-within:bg-white focus-within:border-emerald-600 transition-colors duration-150"
                        >
                            <AppIcon name="search" size={16} color="muted" />
                            <input
                                dir="auto"
                                className="w-full bg-transparent outline-none placeholder-slate-500 text-slate-900 text-sm"
                                type="text"
                                placeholder="Search items, Dhivehi, or code (KND-101)..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                            <button
                                type="submit"
                                className="px-3 py-1.5 rounded-md bg-slate-950 hover:bg-slate-800 text-white text-xs font-semibold shrink-0 transition-colors duration-150"
                            >
                                Search
                            </button>
                        </form>
                    )}

                    {/* Navigation Links */}
                    <div className="flex items-center gap-1.5 sm:gap-3 text-sm font-medium text-slate-600">
                        <Link
                            href="/shop"
                            className="hidden md:inline-block px-2.5 py-1.5 rounded-lg hover:text-slate-950 hover:bg-slate-100 transition-colors duration-150"
                        >
                            Browse
                        </Link>
                        <Link
                            href="/shop?type=ANNOUNCEMENT"
                            className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg hover:text-slate-950 hover:bg-slate-100 transition-colors duration-150"
                        >
                            <AppIcon name="megaphone" size={15} color="slate" />
                            <span>Notices</span>
                        </Link>
                        <Link
                            href="/store"
                            className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs sm:text-sm transition-colors duration-150"
                        >
                            <AppIcon name="dashboard" size={15} color="ink" />
                            <span>Seller Hub</span>
                        </Link>
                        {!authUser && (
                            <Link
                                href="/auth"
                                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors duration-150"
                            >
                                Sign In
                            </Link>
                        )}
                        <Link
                            href="/store/add-product"
                            className="flex items-center gap-1.5 px-3 sm:px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 active:scale-[0.97] text-white rounded-lg transition-transform duration-150 text-xs sm:text-sm font-semibold shrink-0"
                        >
                            <AppIcon name="plus" size={15} color="white" />
                            <span>Post Free</span>
                        </Link>

                        <ThemeToggle className="hidden sm:inline-flex" />

                        {/* Mobile Menu Toggle */}
                        <button
                            type="button"
                            onClick={() => setMobileMenuOpen((prev) => !prev)}
                            aria-label="Toggle navigation menu"
                            aria-expanded={mobileMenuOpen}
                            className="md:hidden p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors duration-150"
                        >
                            <AppIcon name={mobileMenuOpen ? "close" : "list"} size={18} color="ink" />
                        </button>
                    </div>
                </div>

                {/* Mobile Search Row with Search button on the right */}
                {!isHome && (
                    <form
                        onSubmit={handleSearch}
                        className="lg:hidden flex items-center text-sm gap-2 bg-slate-100 border border-slate-200/80 pl-3.5 pr-1.5 py-1.5 rounded-lg mb-3"
                    >
                        <AppIcon name="search" size={16} color="muted" />
                        <input
                            dir="auto"
                            className="w-full bg-transparent outline-none placeholder-slate-500 text-slate-900 text-sm"
                            type="text"
                            placeholder="Search items, Dhivehi, or KND-101..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                        <button
                            type="submit"
                            className="px-3 py-1.5 rounded-md bg-slate-950 hover:bg-slate-800 text-white text-xs font-semibold shrink-0"
                        >
                            Search
                        </button>
                    </form>
                )}

                {/* Mobile Navigation Drawer */}
                {mobileMenuOpen && (
                    <div className="md:hidden pb-3 pt-1 border-t border-slate-100 grid grid-cols-2 gap-2">
                        <Link
                            href="/shop"
                            onClick={() => setMobileMenuOpen(false)}
                            className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-sm font-medium text-slate-800"
                        >
                            <AppIcon name="shop" size={16} color="emerald" />
                            <span>Browse Market</span>
                        </Link>
                        <Link
                            href="/shop?type=ANNOUNCEMENT"
                            onClick={() => setMobileMenuOpen(false)}
                            className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-sm font-medium text-slate-800"
                        >
                            <AppIcon name="megaphone" size={16} color="amberDark" />
                            <span>Announcements</span>
                        </Link>
                        <Link
                            href="/store"
                            onClick={() => setMobileMenuOpen(false)}
                            className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-sm font-medium text-slate-800"
                        >
                            <AppIcon name="dashboard" size={16} color="ink" />
                            <span>Seller Hub</span>
                        </Link>
                        {!authUser ? (
                            <Link
                                href="/auth"
                                onClick={() => setMobileMenuOpen(false)}
                                className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-sm font-medium text-slate-800"
                            >
                                <AppIcon name="user" size={16} color="emerald" />
                                <span>Sign In</span>
                            </Link>
                        ) : (
                            <button
                                type="button"
                                onClick={handleSignOut}
                                className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-sm font-medium text-rose-700 text-left"
                            >
                                <AppIcon name="logout" size={16} color="rose" />
                                <span>Sign Out</span>
                            </button>
                        )}
                        <ThemeToggle
                            showLabel
                            className="col-span-2 justify-start bg-slate-50 border-0"
                        />
                    </div>
                )}
            </div>
        </nav>
    );
};

export default Navbar;
