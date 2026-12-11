import AdminShell from "@/components/AdminShell";
import { getCurrentAdmin } from "@/lib/admin-auth";
import { LOGIN_PATH } from "@/lib/admin-paths";
import { redirect } from "next/navigation";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await getCurrentAdmin();
  if (!admin) redirect(LOGIN_PATH);

  return (
    <AdminShell userEmail={admin.email}>
      {children}
    </AdminShell>
  );
}
