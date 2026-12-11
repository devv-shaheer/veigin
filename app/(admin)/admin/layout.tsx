import { Suspense } from "react";
import AdminShell from "@/components/AdminShell";
import { getCurrentAdmin } from "@/lib/admin-auth";
import { LOGIN_PATH } from "@/lib/admin-paths";
import { redirect } from "next/navigation";

function AdminLoading() {
  return (
    <div
      className="min-h-screen bg-[#fafafa] p-8 text-sm text-[#6b6b6b]"
      role="status"
      aria-live="polite"
    >
      Loading admin workspace…
    </div>
  );
}

async function AuthenticatedAdminShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await getCurrentAdmin();
  if (!admin) redirect(LOGIN_PATH);

  return <AdminShell userEmail={admin.email}>{children}</AdminShell>;
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <AuthenticatedAdminShell>{children}</AuthenticatedAdminShell>
    </Suspense>
  );
}
