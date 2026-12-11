"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import { createClient } from "@/lib/supabase/client";

const LAST_AUTH_KEY = "kandistore_last_auth_method";

function AuthContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const explicitNext = searchParams.get("next");

    const [mode, setMode] = useState("login"); // login | signup | forgot | verify
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [otpCode, setOtpCode] = useState("");
    const [lastUsed, setLastUsed] = useState(null); // "email" | "google" | null
    const [loading, setLoading] = useState(false);

    const supabase = createClient();

    useEffect(() => {
        try {
            const saved = localStorage.getItem(LAST_AUTH_KEY);
            if (saved === "email" || saved === "google") {
                setLastUsed(saved);
            }
        } catch {
            // Ignore storage errors
        }
    }, []);

    const rememberMethod = (method) => {
        try {
            localStorage.setItem(LAST_AUTH_KEY, method);
            setLastUsed(method);
        } catch {
            // Ignore storage errors
        }
    };

    const redirectAfterLogin = async (userId) => {
        if (explicitNext && explicitNext.startsWith("/") && !explicitNext.startsWith("//")) {
            router.push(explicitNext);
            router.refresh();
            return;
        }
        // Default: send to Seller Setup (/create-store) if no seller profile yet, else /store
        try {
            const { data: existingStore } = await supabase
                .from("stores")
                .select("id")
                .eq("user_id", userId)
                .maybeSingle();
            router.push(existingStore ? "/store" : "/create-store");
        } catch {
            router.push("/create-store");
        }
        router.refresh();
    };

    const handleGoogleSignIn = async () => {
        rememberMethod("google");
        setLoading(true);
        try {
            const origin = window.location.origin;
            const nextQuery = explicitNext ? `?next=${encodeURIComponent(explicitNext)}` : "";
            const { error } = await supabase.auth.signInWithOAuth({
                provider: "google",
                options: {
                    redirectTo: `${origin}/auth/callback${nextQuery}`,
                    queryParams: {
                        prompt: "select_account",
                    },
                },
            });
            if (error) {
                toast.error(error.message);
                setLoading(false);
            }
        } catch {
            toast.error("Could not start Google sign-in.");
            setLoading(false);
        }
    };

    const handleLoginOrSignUp = async (e) => {
        e.preventDefault();
        const cleanEmail = email.trim().toLowerCase();
        if (!cleanEmail) {
            toast.error("Please enter your email address.");
            return;
        }
        if (password.length < 8) {
            toast.error("Password must be at least 8 characters long.");
            return;
        }

        setLoading(true);
        try {
            if (mode === "signup") {
                const { data, error } = await supabase.auth.signUp({
                    email: cleanEmail,
                    password,
                    options: {
                        emailRedirectTo: `${window.location.origin}/auth/callback?next=/create-store`,
                    },
                });
                if (error) {
                    toast.error(error.message);
                } else if (data.session && data.user) {
                    rememberMethod("email");
                    toast.success("Account created! Let's set up your seller profile.");
                    await redirectAfterLogin(data.user.id);
                } else {
                    rememberMethod("email");
                    setMode("verify");
                    toast.success("6-digit verification code sent to your email.");
                }
            } else {
                const { data, error } = await supabase.auth.signInWithPassword({
                    email: cleanEmail,
                    password,
                });
                if (error) {
                    toast.error(error.message);
                } else if (data.user) {
                    rememberMethod("email");
                    toast.success("Logged in to KandiStore.");
                    await redirectAfterLogin(data.user.id);
                }
            }
        } finally {
            setLoading(false);
        }
    };

    const handleForgotPassword = async (e) => {
        e.preventDefault();
        const cleanEmail = email.trim().toLowerCase();
        if (!cleanEmail) {
            toast.error("Please enter your email address.");
            return;
        }
        setLoading(true);
        try {
            const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
                redirectTo: `${window.location.origin}/auth/callback?next=/create-store`,
            });
            if (error) {
                toast.error(error.message);
            } else {
                toast.success("Password reset email sent! Check your inbox.");
                setMode("login");
            }
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyOtp = async (e) => {
        e.preventDefault();
        const cleanCode = otpCode.replace(/\D/g, "");
        if (cleanCode.length !== 6) {
            toast.error("Please enter the 6-digit verification code.");
            return;
        }
        setLoading(true);
        try {
            const { data, error } = await supabase.auth.verifyOtp({
                email: email.trim().toLowerCase(),
                token: cleanCode,
                type: "signup",
            });
            if (error) {
                toast.error(error.message);
            } else if (data.user) {
                toast.success("Email verified! Let's set up your seller profile.");
                await redirectAfterLogin(data.user.id);
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-[75vh] flex items-center justify-center px-4 py-12 bg-[#F6F9FF]">
            <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs">
                <div className="text-center mb-6">
                    <img
                        src="/logo-website-256.png"
                        alt="KandiStore"
                        width={48}
                        height={48}
                        className="size-12 object-contain mx-auto"
                    />
                    <h1 className="text-2xl font-bold text-slate-950 mt-3">
                        {mode === "signup"
                            ? "Create your KandiStore account"
                            : mode === "forgot"
                            ? "Reset your password"
                            : mode === "verify"
                            ? "Verify your email"
                            : "Login to KandiStore"}
                    </h1>
                    <p className="text-xs text-slate-500 mt-1">
                        Buy &amp; Sell · Free seller accounts
                    </p>
                </div>

                {mode === "verify" ? (
                    <form onSubmit={handleVerifyOtp} className="space-y-4">
                        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                            Enter the <strong>6-digit code</strong> sent to{" "}
                            <span className="font-semibold">{email}</span>.
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                                6-Digit Verification Code *
                            </label>
                            <input
                                type="text"
                                inputMode="numeric"
                                maxLength={6}
                                pattern="[0-9]{6}"
                                required
                                value={otpCode}
                                onChange={(e) =>
                                    setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                                }
                                placeholder="123456"
                                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-center text-lg tracking-[0.4em] font-bold outline-none focus:border-emerald-600"
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={loading || otpCode.length !== 6}
                            className="w-full h-11 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold disabled:opacity-60"
                        >
                            {loading ? "Verifying..." : "Verify & Continue to Seller Setup"}
                        </button>
                        <button
                            type="button"
                            onClick={() => setMode("login")}
                            className="w-full text-xs text-slate-500 hover:text-slate-800"
                        >
                            Back to Login
                        </button>
                    </form>
                ) : mode === "forgot" ? (
                    <form onSubmit={handleForgotPassword} className="space-y-4">
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                                Email Address *
                            </label>
                            <input
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="you@gmail.com"
                                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm outline-none focus:border-emerald-600"
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full h-11 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold disabled:opacity-60"
                        >
                            {loading ? "Sending..." : "Send Reset Link"}
                        </button>
                        <button
                            type="button"
                            onClick={() => setMode("login")}
                            className="w-full text-xs font-medium text-slate-500 hover:text-slate-800"
                        >
                            Back to Login
                        </button>
                    </form>
                ) : (
                    <>
                        {/* Primary Email/Password Login or Sign Up Form */}
                        <form
                            onSubmit={handleLoginOrSignUp}
                            className={`space-y-4 rounded-xl p-4 border transition-colors duration-150 ${
                                lastUsed === "email"
                                    ? "border-emerald-300 bg-emerald-50/20"
                                    : "border-slate-200 bg-white"
                            }`}
                        >
                            {lastUsed === "email" && (
                                <div className="flex justify-end -mb-2">
                                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                                        Last used
                                    </span>
                                </div>
                            )}

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Email Address *
                                </label>
                                <input
                                    type="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="you@gmail.com"
                                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm outline-none focus:border-emerald-600 bg-white"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Password (min 8 characters) *
                                </label>
                                <input
                                    type="password"
                                    required
                                    minLength={8}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="At least 8 characters"
                                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm outline-none focus:border-emerald-600 bg-white"
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={loading || password.length < 8}
                                className="w-full h-11 rounded-lg bg-emerald-700 hover:bg-emerald-800 active:scale-[0.98] text-white text-sm font-semibold transition-transform duration-150 disabled:opacity-60"
                            >
                                {loading
                                    ? "Please wait..."
                                    : mode === "signup"
                                    ? "Sign Up"
                                    : "Login"}
                            </button>

                            {/* Below right: Forgot Password & next to it Sign Up (or Login) */}
                            <div className="flex items-center justify-end gap-4 pt-1 text-xs">
                                {mode === "login" ? (
                                    <>
                                        <button
                                            type="button"
                                            onClick={() => setMode("forgot")}
                                            className="text-slate-500 hover:text-slate-900 font-medium"
                                        >
                                            Forgot password?
                                        </button>
                                        <span className="text-slate-300">|</span>
                                        <button
                                            type="button"
                                            onClick={() => setMode("signup")}
                                            className="text-emerald-700 hover:text-emerald-800 font-semibold"
                                        >
                                            Sign Up
                                        </button>
                                    </>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => setMode("login")}
                                        className="text-emerald-700 hover:text-emerald-800 font-semibold"
                                    >
                                        Already have an account? Login
                                    </button>
                                )}
                            </div>
                        </form>

                        <div className="flex items-center gap-3 my-5">
                            <div className="h-px bg-slate-200 flex-1" />
                            <span className="text-[11px] font-medium text-slate-400 uppercase">
                                or
                            </span>
                            <div className="h-px bg-slate-200 flex-1" />
                        </div>

                        {/* Below it: Continue with Google + Last used highlight */}
                        <div className="relative">
                            {lastUsed === "google" && (
                                <span className="absolute -top-2.5 right-3 z-10 text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200">
                                    Last used
                                </span>
                            )}
                            <button
                                type="button"
                                disabled={loading}
                                onClick={handleGoogleSignIn}
                                className={`w-full h-11 rounded-lg border font-semibold text-sm flex items-center justify-center gap-2.5 active:scale-[0.98] transition-transform duration-150 disabled:opacity-60 ${
                                    lastUsed === "google"
                                        ? "border-emerald-400 bg-emerald-50/40 hover:bg-emerald-50 text-slate-950"
                                        : "border-slate-300 bg-white hover:bg-slate-50 text-slate-900"
                                }`}
                            >
                                <svg className="size-4" viewBox="0 0 24 24" aria-hidden="true">
                                    <path
                                        fill="#4285F4"
                                        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64z"
                                    />
                                    <path
                                        fill="#34A853"
                                        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24z"
                                    />
                                    <path
                                        fill="#FBBC05"
                                        d="M5.28 14.29A7.22 7.22 0 0 1 4.9 12c0-.79.14-1.56.38-2.29v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4-3.1z"
                                    />
                                    <path
                                        fill="#EA4335"
                                        d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.1c.95-2.84 3.6-4.95 6.72-4.95z"
                                    />
                                </svg>
                                <span>Continue with Google</span>
                            </button>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}

export default function AuthPage() {
    return (
        <Suspense
            fallback={
                <div className="min-h-[60vh] flex items-center justify-center text-sm text-slate-500">
                    Loading login...
                </div>
            }
        >
            <AuthContent />
        </Suspense>
    );
}
