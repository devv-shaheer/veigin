import { verifySession } from "@/lib/admin-auth";
import { query } from "@/lib/db";
import { fetchRecentProducts, fetchDashboardStats } from "@/lib/admin/dashboard";
import { redirect } from "next/navigation";
import Link from "next/link";
import { LOGIN_PATH } from "@/lib/admin-paths";

export const metadata = {
  title: "Overview · Admin Panel",
  description: "VEIGIN admin dashboard overview",
  robots: {
    index: false,
    follow: false,
  },
} as const;

type RecentOrder = {
  id: number;
  order_number: string;
  customer_name: string;
  email: string;
  total: number;
  order_status: string;
  payment_status: string;
  created_at: string;
};

type OverviewCounts = {
  total_categories: number;
  total_orders: number;
  pending_orders: number;
  attention_orders: number;
};

async function fetchRecentOrders(): Promise<RecentOrder[]> {
  const rows = await query<Omit<RecentOrder, "total"> & { total: number | string }>(
    `SELECT
       id,
       order_number,
       customer_name,
       email,
       total,
       order_status,
       payment_status,
       created_at
     FROM orders
     ORDER BY created_at DESC
     LIMIT 5`,
  );

  return rows.map((order) => ({
    ...order,
    total: Number(order.total),
  }));
}

export default async function AdminPage() {
  const session = await verifySession();
  if (!session) redirect(LOGIN_PATH);

  const [recentProducts, stats, recentOrders, countRows] = await Promise.all([
    fetchRecentProducts(),
    fetchDashboardStats(),
    fetchRecentOrders(),
    query<OverviewCounts>(
      `SELECT
         (SELECT COUNT(*) FROM categories) AS total_categories,
         (SELECT COUNT(*) FROM orders) AS total_orders,
         (SELECT COUNT(*) FROM orders
           WHERE payment_status = 'awaiting_payment'
              OR order_status IN ('placed', 'processing')) AS pending_orders,
         (SELECT COUNT(*) FROM orders
           WHERE order_status IN ('cancellation_requested', 'replacement_requested')) AS attention_orders`,
    ),
  ]);

  const counts = countRows[0] ?? {
    total_categories: 0,
    total_orders: 0,
    pending_orders: 0,
    attention_orders: 0,
  };

  const totalCategories = Number(counts.total_categories);
  const totalOrders = Number(counts.total_orders);
  const pendingOrders = Number(counts.pending_orders);
  const attentionOrders = Number(counts.attention_orders);
  const lowStockCount = stats.lowStock;

  return (
    <div className="mx-auto max-w-7xl">
      <header className="mb-8">
        <h1 className="mb-2 text-2xl font-semibold tracking-tight text-[var(--admin-text)] lg:text-3xl">
          Overview
        </h1>
        <p className="max-w-2xl text-base text-[var(--admin-text-muted)]">
          A live snapshot of your catalogue, orders, and inventory.
        </p>
      </header>

      <section className="mb-8" aria-label="Store summary">
        <div className="admin-shell__stats-grid">
          <div className="admin-shell__stat">
            <div className="admin-shell__stat-label">Total Products</div>
            <div className="admin-shell__stat-value">{stats.products.toLocaleString()}</div>
          </div>

          <div className="admin-shell__stat">
            <div className="admin-shell__stat-label">Total Orders</div>
            <div className="admin-shell__stat-value">{totalOrders.toLocaleString()}</div>
          </div>

          <div className="admin-shell__stat">
            <div className="admin-shell__stat-label">Pending Orders</div>
            <div className="admin-shell__stat-value">
              {pendingOrders.toLocaleString()}
              {attentionOrders > 0 && (
                <span className="admin-shell__badge admin-shell__badge--warning ml-2 text-xs">
                  {attentionOrders} need review
                </span>
              )}
            </div>
          </div>

          <div className="admin-shell__stat">
            <div className="admin-shell__stat-label">Categories</div>
            <div className="admin-shell__stat-value">{totalCategories.toLocaleString()}</div>
          </div>

          <div className="admin-shell__stat">
            <div className="admin-shell__stat-label">Low Stock Items</div>
            <div
              className={`admin-shell__stat-value ${lowStockCount > 0 ? "" : "admin-shell__stat-value--placeholder"}`}
              style={{ color: lowStockCount > 0 ? "var(--admin-amber)" : "var(--admin-text)" }}
            >
              {lowStockCount > 0 ? lowStockCount.toLocaleString() : "—"}
              {lowStockCount > 0 && (
                <span className="admin-shell__badge admin-shell__badge--warning ml-2 text-xs">
                  Restock needed
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="mb-8">
        <div className="admin-shell__card">
          <div className="admin-shell__card-header">
            <h2 className="admin-shell__card-title">Quick Actions</h2>
            <p className="admin-shell__card-desc">Common tasks to manage your store.</p>
          </div>
          <div className="admin-shell__actions flex flex-wrap gap-3">
            <Link href="/admin/products?action=new" className="admin-shell__btn admin-shell__btn--primary">
              + Add Product
            </Link>
            <Link href="/admin/products" className="admin-shell__btn admin-shell__btn--secondary">
              View All Products
            </Link>
            <Link href="/admin/orders" className="admin-shell__btn admin-shell__btn--secondary">
              Manage Orders
            </Link>
            <Link href="/admin/inventory" className="admin-shell__btn admin-shell__btn--ghost">
              Check Inventory
            </Link>
            <Link href="/admin/customers" className="admin-shell__btn admin-shell__btn--ghost">
              View Customers
            </Link>
            <Link href="/admin/settings" className="admin-shell__btn admin-shell__btn--ghost">
              Store Settings
            </Link>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-8 lg:grid-cols-2" aria-label="Recent activity">
        <div className="admin-shell__card">
          <div className="admin-shell__card-header flex flex-row items-center justify-between">
            <div>
              <h2 className="admin-shell__card-title">Recent Products</h2>
              <p className="admin-shell__card-desc">Latest products added to your catalogue.</p>
            </div>
            <Link href="/admin/products" className="text-sm font-medium hover:underline" style={{ color: "var(--admin-crimson)" }}>
              View All
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="admin-shell__table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentProducts.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="admin-shell__empty">
                      <p>
                        No products yet.{" "}
                        <Link href="/admin/products?action=new" className="underline hover:no-underline" style={{ color: "var(--admin-crimson)" }}>
                          Add your first product
                        </Link>.
                      </p>
                    </td>
                  </tr>
                ) : (
                  recentProducts.map((product) => (
                    <tr key={product.id}>
                      <td>
                        <div className="font-medium text-[var(--admin-text)]">{product.name}</div>
                        <div className="font-mono text-xs" style={{ color: "var(--admin-text-muted)" }}>
                          /{product.slug}
                        </div>
                      </td>
                      <td style={{ color: "var(--admin-text-muted)" }}>
                        {product.category_name || <span className="italic">Unassigned</span>}
                      </td>
                      <td className="font-mono text-[var(--admin-text)]">
                        PKR {product.price.toLocaleString()}
                      </td>
                      <td className="font-mono">
                        <span
                          className={product.stock === 0 ? "font-bold" : ""}
                          style={{ color: product.stock === 0 ? "var(--admin-crimson)" : "var(--admin-text)" }}
                        >
                          {product.stock}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`admin-shell__badge ${
                            product.stock === 0 || product.availability === "sold_out"
                              ? "admin-shell__badge--danger"
                              : product.availability === "exclusive"
                                ? "admin-shell__badge--warning"
                                : "admin-shell__badge--success"
                          }`}
                        >
                          {product.stock === 0 ? "Sold Out" : product.availability.replaceAll("_", " ")}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="admin-shell__card">
          <div className="admin-shell__card-header flex flex-row items-center justify-between">
            <div>
              <h2 className="admin-shell__card-title">Recent Orders</h2>
              <p className="admin-shell__card-desc">Latest customer orders.</p>
            </div>
            <Link href="/admin/orders" className="text-sm font-medium hover:underline" style={{ color: "var(--admin-crimson)" }}>
              View All
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="admin-shell__table">
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Customer</th>
                  <th>Total</th>
                  <th>Order Status</th>
                  <th>Payment</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="admin-shell__empty">
                      No orders yet. New orders will appear here.
                    </td>
                  </tr>
                ) : (
                  recentOrders.map((order) => (
                    <tr key={order.id}>
                      <td className="font-mono font-medium text-[var(--admin-text)]">{order.order_number}</td>
                      <td>
                        <div className="font-medium text-[var(--admin-text)]">{order.customer_name}</div>
                        <div className="font-mono text-xs" style={{ color: "var(--admin-text-muted)" }}>
                          {order.email}
                        </div>
                      </td>
                      <td className="font-mono text-[var(--admin-text)]">
                        PKR {order.total.toLocaleString()}
                      </td>
                      <td>
                        <span
                          className={`admin-shell__badge ${
                            order.order_status === "delivered"
                              ? "admin-shell__badge--success"
                              : ["cancelled", "refunded"].includes(order.order_status)
                                ? "admin-shell__badge--danger"
                                : ["dispatched", "in_transit", "cancellation_requested", "replacement_requested"].includes(order.order_status)
                                  ? "admin-shell__badge--warning"
                                  : "admin-shell__badge--neutral"
                          }`}
                        >
                          {order.order_status.replaceAll("_", " ")}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`admin-shell__badge ${
                            order.payment_status === "paid"
                              ? "admin-shell__badge--success"
                              : order.payment_status === "rejected"
                                ? "admin-shell__badge--danger"
                                : "admin-shell__badge--warning"
                          }`}
                        >
                          {order.payment_status.replaceAll("_", " ")}
                        </span>
                      </td>
                      <td style={{ color: "var(--admin-text-muted)" }}>
                        {new Date(order.created_at).toLocaleDateString("en-GB", {
                          day: "2-digit",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
