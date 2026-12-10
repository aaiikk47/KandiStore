import AdminLayout from "@/components/admin/AdminLayout";

export const metadata = {
    title: "KandiStore — Master Admin",
    description: "Master seller directory and community moderation for KandiStore.",
};

export default function AdminRootLayout({ children }) {
    return <AdminLayout>{children}</AdminLayout>;
}
