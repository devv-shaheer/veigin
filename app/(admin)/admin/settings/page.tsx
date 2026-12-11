import { verifySession } from "@/lib/admin-auth";
import { query, withTransaction } from "@/lib/db";
import { LOGIN_PATH } from "@/lib/admin-paths";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Store Settings | VEIGIN Admin",
  robots: { index: false, follow: false },
};

const settingsSchema = z.object({
  delivery_fee: z.coerce.number().int().min(0).max(100000),
  discount_threshold: z.coerce.number().int().min(0).max(10000000),
  discount_percent: z.coerce.number().int().min(0).max(100),
  payment_hold_hours: z.coerce.number().int().min(1).max(168),
});

async function saveSettingsAction(formData: FormData) {
  "use server";
  const session = await verifySession();
  if (!session) redirect(LOGIN_PATH);

  const parsed = settingsSchema.safeParse({
    delivery_fee: formData.get("delivery_fee"),
    discount_threshold: formData.get("discount_threshold"),
    discount_percent: formData.get("discount_percent"),
    payment_hold_hours: formData.get("payment_hold_hours"),
  });
  if (!parsed.success) redirect("/admin/settings?error=invalid");

  await withTransaction(async (connection) => {
    for (const [key, value] of Object.entries(parsed.data)) {
      await connection.execute(
        "INSERT INTO settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)",
        [key, String(value)],
      );
    }
  });

  revalidatePath("/admin/settings");
  revalidatePath("/", "layout");
  redirect("/admin/settings?success=saved");
}

export default async function AdminSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ success?: string; error?: string }>;
}) {
  const session = await verifySession();
  if (!session) redirect(LOGIN_PATH);

  const params = await searchParams;
  const rows = await query<{ setting_key: string; setting_value: string }>(
    "SELECT setting_key, setting_value FROM settings WHERE setting_key IN (?, ?, ?, ?)",
    ["delivery_fee", "discount_threshold", "discount_percent", "payment_hold_hours"],
  );
  const values = new Map(rows.map((row) => [row.setting_key, row.setting_value]));
  const defaults = {
    delivery_fee: values.get("delivery_fee") ?? "200",
    discount_threshold: values.get("discount_threshold") ?? "5000",
    discount_percent: values.get("discount_percent") ?? "10",
    payment_hold_hours: values.get("payment_hold_hours") ?? "24",
  };

  const fields = [
    { name: "delivery_fee", label: "Standard delivery fee", suffix: "PKR", hint: "Charged below the automatic-discount threshold." },
    { name: "discount_threshold", label: "Automatic discount threshold", suffix: "PKR", hint: "Minimum subtotal required to qualify." },
    { name: "discount_percent", label: "Automatic discount", suffix: "%", hint: "Percentage discount applied when the threshold is reached." },
    { name: "payment_hold_hours", label: "Payment hold period", suffix: "hours", hint: "How long a payment can remain pending." },
  ] as const;

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-8">
        <p className="font-poppins text-xs uppercase tracking-[0.2em] text-[var(--admin-text-muted)]">Store configuration</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[var(--admin-text)]">Settings</h1>
        <p className="mt-2 text-sm text-[var(--admin-text-muted)]">The small set of settings currently used by checkout and order handling.</p>
      </div>

      {params.success === "saved" && <p role="status" className="mb-5 rounded-md border p-4 text-sm" style={{ borderColor: "var(--admin-emerald-border)", background: "var(--admin-emerald-subtle)", color: "var(--admin-emerald)" }}>Store settings saved.</p>}
      {params.error && <p role="alert" className="mb-5 rounded-md border p-4 text-sm" style={{ borderColor: "var(--admin-crimson-border)", background: "var(--admin-crimson-subtle)", color: "var(--admin-crimson)" }}>Check the values and try again.</p>}

      <form action={saveSettingsAction} className="admin-shell__card space-y-6">
        {fields.map((field) => (
          <div key={field.name} className="grid gap-2 sm:grid-cols-[1fr_220px] sm:items-center">
            <div>
              <label htmlFor={field.name} className="admin-shell__label">{field.label}</label>
              <p className="text-xs leading-5" style={{ color: "var(--admin-text-muted)" }}>{field.hint}</p>
            </div>
            <div className="relative">
              <input id={field.name} name={field.name} type="number" min={field.name === "payment_hold_hours" ? 1 : 0} max={field.name === "discount_percent" ? 100 : undefined} step="1" required defaultValue={defaults[field.name]} className="admin-shell__input pr-16" />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs" style={{ color: "var(--admin-text-muted)" }}>{field.suffix}</span>
            </div>
          </div>
        ))}
        <div className="flex justify-end border-t pt-5" style={{ borderColor: "var(--admin-border)" }}>
          <button type="submit" className="admin-shell__btn admin-shell__btn--primary">Save settings</button>
        </div>
      </form>
    </div>
  );
}
