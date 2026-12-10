"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import AppIcon from "@/components/AppIcon";
import { formatShortDateTime } from "@/lib/kanditheemu";

export default function AdminMasterAdminsPage() {
    const [admins, setAdmins] = useState([]);
    const [loading, setLoading] = useState(true);
    const [newEmail, setNewEmail] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const loadAdmins = async () => {
        try {
            const res = await fetch("/api/admin/admins", { cache: "no-store" });
            const data = await res.json();
            if (res.ok) {
                setAdmins(data.admins || []);
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadAdmins();
    }, []);

    const handleAddAdmin = async (e) => {
        e.preventDefault();
        const email = newEmail.trim().toLowerCase();
        if (!email) return;

        setSubmitting(true);
        try {
            const res = await fetch("/api/admin/admins", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email }),
            });
            const data = await res.json();
            if (!res.ok) {
                toast.error(data.error || "Could not add admin");
            } else {
                toast.success(`Authorized ${email} as Master Admin.`);
                setNewEmail("");
                await loadAdmins();
            }
        } finally {
            setSubmitting(false);
        }
    };

    const handleRemoveAdmin = async (email) => {
        const res = await fetch("/api/admin/admins", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email }),
        });
        const data = await res.json();
        if (!res.ok) {
            toast.error(data.error || "Could not remove admin");
        } else {
            toast.success(`Removed ${email} from Master Admins.`);
            await loadAdmins();
        }
    };

    return (
        <div className="max-w-3xl pb-20 space-y-6">
            <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-950">
                    Authorized Master Admins
                </h1>
                <p className="text-sm text-slate-500 mt-1">
                    Authorize trusted Gmail accounts to sign in to the KandiStore Master Admin panel.
                    The primary owner (<strong>mhd.aaiikk@gmail.com</strong>) is permanently protected.
                </p>
            </div>

            {/* Authorize New Gmail Form */}
            <form
                onSubmit={handleAddAdmin}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row gap-3"
            >
                <div className="flex-1 flex items-center gap-2.5 bg-slate-50 border border-slate-300 rounded-lg px-3.5 py-2.5 focus-within:bg-white focus-within:border-emerald-600">
                    <AppIcon name="mail" size={16} color="muted" />
                    <input
                        type="email"
                        required
                        value={newEmail}
                        onChange={(e) => setNewEmail(e.target.value)}
                        placeholder="Enter Gmail address to authorize (e.g. friend@gmail.com)"
                        className="w-full bg-transparent outline-none text-sm text-slate-900"
                    />
                </div>
                <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 active:scale-[0.98] text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-60"
                >
                    <AppIcon name="plus" size={15} color="white" />
                    <span>{submitting ? "Adding..." : "Authorize Gmail"}</span>
                </button>
            </form>

            {/* Admin List */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Active Master Admins ({admins.length})
                    </p>
                </div>

                {loading ? (
                    <div className="p-6 text-sm text-slate-500 text-center">Loading admins...</div>
                ) : (
                    <div className="divide-y divide-slate-100">
                        {admins.map((admin) => (
                            <div
                                key={admin.email}
                                className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                            >
                                <div className="flex items-center gap-3">
                                    <span className="size-9 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                                        <AppIcon
                                            name="shield"
                                            size={18}
                                            color={admin.is_primary ? "emerald" : "ink"}
                                        />
                                    </span>
                                    <div>
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <p className="text-sm font-semibold text-slate-950">
                                                {admin.email}
                                            </p>
                                            {admin.is_primary && (
                                                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800">
                                                    Primary · Protected
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-xs text-slate-500 mt-0.5">
                                            Added by {admin.added_by || "system"} ·{" "}
                                            {formatShortDateTime(admin.created_at)}
                                        </p>
                                    </div>
                                </div>

                                {!admin.is_primary && (
                                    <button
                                        type="button"
                                        onClick={() => handleRemoveAdmin(admin.email)}
                                        className="px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold inline-flex items-center gap-1.5 self-start sm:self-center"
                                    >
                                        <AppIcon name="trash" size={14} color="rose" />
                                        <span>Revoke</span>
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
