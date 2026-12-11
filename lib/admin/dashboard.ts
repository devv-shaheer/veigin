import { query } from "@/lib/db";

export type RecentProduct = {
  id: number;
  name: string;
  slug: string;
  price: number;
  stock: number;
  availability: string;
  category_name: string | null;
};

export type DashboardStats = {
  products: number;
  lowStock: number;
};

// Admin queries deliberately surface database errors instead of disguising them
// as empty dashboard data.
export async function fetchRecentProducts(limit = 5): Promise<RecentProduct[]> {
  const rows = await query<{
    id: number;
    name: string;
    slug: string;
    price: number;
    stock: number;
    availability: string;
    category_name: string | null;
  }>(
    `SELECT
       p.id,
       p.name,
       p.slug,
       p.price,
       p.stock,
       p.availability,
       c.name AS category_name
     FROM products p
     LEFT JOIN categories c ON c.id = p.category_id
     WHERE p.availability <> 'archived'
     ORDER BY p.id DESC
     LIMIT ?`,
    [limit],
  );

  return rows.map((row) => ({
    id: Number(row.id),
    name: row.name,
    slug: row.slug,
    price: Number(row.price),
    stock: Number(row.stock),
    availability: row.availability,
    category_name: row.category_name,
  }));
}

export async function fetchDashboardStats(): Promise<DashboardStats> {
  const rows = await query<{ total: number; low: number | null }>(
    `SELECT
       COUNT(*) AS total,
       SUM(CASE WHEN stock BETWEEN 1 AND 5 THEN 1 ELSE 0 END) AS low
     FROM products
     WHERE availability <> 'archived'`,
  );

  return {
    products: Number(rows[0]?.total ?? 0),
    lowStock: Number(rows[0]?.low ?? 0),
  };
}
