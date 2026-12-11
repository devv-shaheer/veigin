export const metadata = {
  title: "Admin Access | VEIGIN",
  robots: { index: false, follow: false },
};

export default function AdminLoginLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="admin-shell admin-shell__login">
      <div className="admin-shell__login-card">
        <div className="admin-shell__login-brand">
          <img src="/brand/logo-bone.png" alt="VEIGIN" className="mx-auto h-10 w-auto" />
          <h1 className="admin-shell__login-title">Admin Access</h1>
          <p className="admin-shell__login-subtitle">Sign in to manage the store</p>
        </div>
        <div className="admin-shell__login-form">{children}</div>
      </div>
    </div>
  );
}
