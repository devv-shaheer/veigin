"use server";

import type { RowDataPacket } from "mysql2/promise";

import { verifySession } from "@/lib/admin-auth";
import { query, withTransaction } from "@/lib/db";
import { deriveAvailability } from "@/lib/inventory";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

function refresh() {
  revalidatePath("/admin/inventory");
  revalidatePath("/admin/products");
  revalidatePath("/products");
  revalidatePath("/");
}

export async function adjustStockAction(formData: FormData): Promise<void> {
  const session = await verifySession();
  if (!session) redirect("/arsadmin");
  const id = Number(formData.get("id"));
  const adjustment = Number(formData.get("adjustment"));
  const reason = String(formData.get("reason") ?? "Manual adjustment").trim().slice(0, 255) || "Manual adjustment";
  if (!Number.isInteger(id) || id < 1 || !Number.isInteger(adjustment) || adjustment === 0) redirect("/admin/inventory?error=invalid-adjustment");

  await withTransaction(async (conn) => {
    const [rows] = await conn.query<Array<RowDataPacket & { stock: number; availability: string }>>(
      "SELECT stock, availability FROM products WHERE id = ? FOR UPDATE", [id]
    );
    const product = rows[0];
    if (!product || product.availability === "archived") throw new Error("Product unavailable");
    const oldStock = Number(product.stock);
    const newStock = Math.max(0, oldStock + adjustment);
    await conn.execute(
      "UPDATE products SET stock = ?, availability = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
      [newStock, deriveAvailability(newStock, product.availability), id]
    );
    await conn.execute(
      "INSERT INTO stock_audit (product_id, admin_user_id, change_type, old_stock, new_stock, adjustment, reason, reference_type, reference_id) VALUES (?, ?, 'adjustment', ?, ?, ?, ?, 'manual', NULL)",
      [id, session.adminId, oldStock, newStock, newStock - oldStock, reason]
    );
  });
  refresh();
  redirect("/admin/inventory?success=adjusted");
}

export async function archiveProductAction(formData: FormData): Promise<void> {
  const session = await verifySession();
  if (!session) redirect("/arsadmin");
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id < 1) redirect("/admin/inventory?error=invalid-product");
  await query(
    "UPDATE products SET availability = 'archived', show_on_home = 0, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
    [id]
  );
  refresh();
  redirect("/admin/inventory?success=archived");
}

export async function restoreProductAction(formData: FormData): Promise<void> {
  const session = await verifySession();
  if (!session) redirect("/arsadmin");
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id < 1) redirect("/admin/products?error=invalid-product");
  await withTransaction(async (conn) => {
    const [rows] = await conn.query<Array<RowDataPacket & { stock: number; availability: string }>>(
      "SELECT stock, availability FROM products WHERE id = ? FOR UPDATE", [id]
    );
    const product = rows[0];
    if (!product || product.availability !== "archived") throw new Error("Product is not archived");
    await conn.execute(
      "UPDATE products SET availability = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
      [deriveAvailability(Number(product.stock)), id]
    );
  });
  refresh();
  redirect("/admin/products?success=restored");
}
