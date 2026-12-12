import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { withTransaction } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { deriveAvailability } from "@/lib/inventory";
import type { PoolConnection, RowDataPacket } from "mysql2/promise";

const schema = z.object({
  customerName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(7).max(20),
  email: z.string().trim().email().max(200),
  promoConsent: z.boolean().optional(),
  address: z.string().trim().min(5).max(500),
  city: z.string().trim().min(2).max(80),
  items: z.array(z.object({ productId: z.number().int().positive(), quantity: z.number().int().positive().max(50) })).min(1).max(50),
});
type ProductRow = RowDataPacket & { id: number; name: string; price: number; stock: number; availability: string };
class OrderError extends Error {}
const makeOrderNumber = () => "VGN-" + randomBytes(5).toString("hex").toUpperCase();

export async function POST(request: Request) {
  let raw: unknown;
  try { raw = await request.json(); }
  catch { return NextResponse.json({ error: "Invalid order details." }, { status: 400 }); }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: "Please complete all required fields with valid details." }, { status: 400 });
  const payload = parsed.data;
  const quantities = new Map<number, number>();
  for (const item of payload.items) quantities.set(item.productId, (quantities.get(item.productId) || 0) + item.quantity);
  const settings = await getSettings();
  try {
    const result = await withTransaction(async (conn: PoolConnection) => {
      const ids = Array.from(quantities.keys());
      const placeholders = ids.map(() => "?").join(",");
      const [rows] = await conn.query<ProductRow[]>( "SELECT id, name, price, stock, availability FROM products WHERE id IN (" + placeholders + ") FOR UPDATE", ids );
      const products = new Map(rows.map((row) => [Number(row.id), row]));
      if (products.size !== ids.length) throw new OrderError("One or more products are no longer available.");
      const verified: Array<{ id: number; name: string; price: number; quantity: number; stock: number }> = [];
      for (const [id, quantity] of quantities) {
        const product = products.get(id);
        if (!product || product.availability === "archived" || product.availability === "sold_out") throw new OrderError("One or more products are no longer available.");
        if (quantity > Number(product.stock)) throw new OrderError("Insufficient stock for " + product.name + ".");
        verified.push({ id, name: product.name, price: Number(product.price), quantity, stock: Number(product.stock) });
      }
      const subtotal = verified.reduce((sum, item) => sum + item.price * item.quantity, 0);
      const autoDiscount = subtotal >= settings.discountThreshold ? Math.floor(subtotal * settings.discountPercent / 100) : 0;
      const deliveryFee = subtotal >= settings.discountThreshold ? 0 : settings.deliveryFee;
      const total = Math.max(0, subtotal - autoDiscount + deliveryFee);
      let orderNumber = ""; let orderId = 0;
      for (let attempt = 0; attempt < 3; attempt += 1) {
        orderNumber = makeOrderNumber();
        try {
          const [insert] = await conn.execute("INSERT INTO orders (order_number, customer_name, phone, email, address, city, subtotal, auto_discount, delivery_fee, total, payment_method, payment_status, order_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'cod', 'awaiting_payment', 'placed')", [orderNumber, payload.customerName, payload.phone, payload.email, payload.address, payload.city, subtotal, autoDiscount, deliveryFee, total]);
          orderId = Number((insert as { insertId: number }).insertId); break;
        } catch (error) { if ((error as { code?: string }).code !== "ER_DUP_ENTRY" || attempt === 2) throw error; }
      }
      if (!orderId) throw new Error("Could not create order.");
      for (const item of verified) {
        await conn.execute("INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (?, ?, ?, ?, ?)", [orderId, item.id, item.name, item.price, item.quantity]);
        const newStock = item.stock - item.quantity;
        await conn.execute("UPDATE products SET stock = ?, availability = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", [newStock, deriveAvailability(newStock), item.id]);
        await conn.execute("INSERT INTO stock_audit (product_id, admin_user_id, change_type, old_stock, new_stock, adjustment, reason, reference_type, reference_id) VALUES (?, NULL, 'order', ?, ?, ?, 'Order placed', 'order', ?)", [item.id, item.stock, newStock, -item.quantity, orderId]);
      }
      return { orderId, orderNumber };
    });
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof OrderError) return NextResponse.json({ error: error.message }, { status: 409 });
    console.error("[orders] Failed to create order", error);
    return NextResponse.json({ error: "Could not place your order. Please try again." }, { status: 500 });
  }
}