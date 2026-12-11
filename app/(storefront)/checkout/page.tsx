"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/components/CartProvider";

function money(value: number) {
  return "PKR " + value.toLocaleString("en-PK");
}

const fieldClass =
  "mt-2 w-full rounded-sm border border-border bg-background px-4 py-3 font-poppins text-sm text-foreground placeholder:text-muted transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15";

const labelClass =
  "block font-poppins text-[10px] font-medium uppercase tracking-[0.18em] text-muted";

export default function CheckoutPage() {
  const { items, subtotal, count, clear } = useCart();
  const router = useRouter();
  const [deliveryFee, setDeliveryFee] = useState(200);
  const [discountPercent, setDiscountPercent] = useState(10);
  const [discountThreshold, setDiscountThreshold] = useState(5000);
  const autoDiscount =
    subtotal >= discountThreshold
      ? Math.floor((subtotal * discountPercent) / 100)
      : 0;
  const chargedDelivery = subtotal >= discountThreshold ? 0 : deliveryFee;
  const total = Math.max(0, subtotal - autoDiscount + chargedDelivery);

  useEffect(() => {
    let active = true;

    fetch("/api/store-settings")
      .then((response) => response.json())
      .then((settings) => {
        if (!active) return;
        if (Number.isFinite(settings.deliveryFee)) setDeliveryFee(settings.deliveryFee);
        if (Number.isFinite(settings.discountPercent)) setDiscountPercent(settings.discountPercent);
        if (Number.isFinite(settings.discountThreshold)) setDiscountThreshold(settings.discountThreshold);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const [form, setForm] = useState({
    customerName: "",
    phone: "",
    email: "",
    promoConsent: false,
    address: "",
    city: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const update = (key: keyof typeof form, value: string | boolean) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (items.length === 0 || submitting) return;

    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: form.customerName,
          phone: form.phone,
          email: form.email,
          promoConsent: form.promoConsent,
          address: form.address,
          city: form.city,
          items: items.map((item) => ({
            productId: item.productId,
            name: item.name,
            price: item.price,
            quantity: item.quantity,
          })),
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Your order could not be placed.");

      clear();
      router.push(`/checkout/success?order=${encodeURIComponent(data.orderNumber)}`);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Your order could not be placed. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <main className="mx-auto min-h-[65vh] w-full max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-xl flex-col items-center border-y border-border py-20 text-center">
          <p className="font-poppins text-[10px] uppercase tracking-[0.24em] text-muted">
            Checkout
          </p>
          <h1 className="mt-4 font-heading text-5xl text-foreground sm:text-6xl">
            Your cart is empty<span className="text-accent">.</span>
          </h1>
          <p className="mt-4 font-poppins text-sm leading-7 text-muted">
            There are no pieces waiting to be checked out just yet.
          </p>
          <Link
            href="/products"
            className="mt-8 border border-foreground px-7 py-3 font-poppins text-[10px] uppercase tracking-[0.18em] text-foreground transition-colors hover:bg-foreground hover:text-background"
          >
            Explore the collection
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14 lg:px-8">
      <header className="mb-9 border-b border-border pb-7">
        <p className="font-poppins text-[10px] font-medium uppercase tracking-[0.25em] text-muted">
          VEIGIN / FINAL STEP
        </p>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-heading text-5xl leading-none text-foreground sm:text-6xl">
              Checkout<span className="text-accent">.</span>
            </h1>
            <p className="mt-3 max-w-xl font-poppins text-sm leading-6 text-muted">
              Your selection is almost yours. Add your delivery details to place a cash-on-delivery order.
            </p>
          </div>
          <p className="font-poppins text-[10px] uppercase tracking-[0.16em] text-muted">
            {count} {count === 1 ? "piece" : "pieces"} · Cash on delivery
          </p>
        </div>
      </header>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-10">
        <form onSubmit={onSubmit} className="space-y-6">
          <section className="border border-border bg-surface/60 p-5 sm:p-7">
            <div className="mb-6 flex items-start gap-4">
              <span className="font-anton text-sm text-accent">01</span>
              <div>
                <h2 className="font-poppins text-sm font-semibold uppercase tracking-[0.12em] text-foreground">
                  Contact details
                </h2>
                <p className="mt-1 font-poppins text-xs leading-5 text-muted">
                  The details we’ll use to confirm your order.
                </p>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className={labelClass} htmlFor="customerName">Full name</label>
                <input
                  id="customerName"
                  name="customerName"
                  autoComplete="name"
                  required
                  value={form.customerName}
                  onChange={(event) => update("customerName", event.target.value)}
                  placeholder="Your name"
                  className={fieldClass}
                />
              </div>

              <div>
                <label className={labelClass} htmlFor="phone">Contact number</label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  required
                  value={form.phone}
                  onChange={(event) => update("phone", event.target.value)}
                  placeholder="+92 ..."
                  className={fieldClass}
                />
              </div>

              <div className="sm:col-span-2">
                <label className={labelClass} htmlFor="email">Email address</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={form.email}
                  onChange={(event) => update("email", event.target.value)}
                  placeholder="you@example.com"
                  className={fieldClass}
                />
              </div>
            </div>

            <label className="mt-6 flex cursor-pointer items-start gap-3 border-t border-border pt-5 font-poppins text-xs leading-5 text-muted">
              <input
                type="checkbox"
                checked={form.promoConsent}
                onChange={(event) => update("promoConsent", event.target.checked)}
                className="mt-0.5 size-4 shrink-0 accent-accent"
              />
              <span>Send me occasional collection updates and promotional emails.</span>
            </label>
          </section>

          <section className="border border-border bg-surface/60 p-5 sm:p-7">
            <div className="mb-6 flex items-start gap-4">
              <span className="font-anton text-sm text-accent">02</span>
              <div>
                <h2 className="font-poppins text-sm font-semibold uppercase tracking-[0.12em] text-foreground">
                  Delivery address
                </h2>
                <p className="mt-1 font-poppins text-xs leading-5 text-muted">
                  Give us the address where your order should arrive.
                </p>
              </div>
            </div>

            <div className="space-y-5">
              <div>
                <label className={labelClass} htmlFor="address">Full address</label>
                <textarea
                  id="address"
                  name="address"
                  autoComplete="street-address"
                  required
                  rows={4}
                  value={form.address}
                  onChange={(event) => update("address", event.target.value)}
                  placeholder="House, street, area, and any helpful delivery directions"
                  className={`${fieldClass} min-h-28 resize-y leading-6`}
                />
              </div>

              <div>
                <label className={labelClass} htmlFor="city">City</label>
                <input
                  id="city"
                  name="city"
                  autoComplete="address-level2"
                  required
                  value={form.city}
                  onChange={(event) => update("city", event.target.value)}
                  placeholder="Your city"
                  className={fieldClass}
                />
              </div>
            </div>
          </section>

          {error && (
            <p
              role="alert"
              className="border border-accent/30 bg-accent/5 px-4 py-3 font-poppins text-xs leading-5 text-accent"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="group flex w-full items-center justify-between border border-accent bg-accent px-6 py-4 font-poppins text-[11px] font-semibold uppercase tracking-[0.18em] text-white transition-colors duration-150 hover:bg-transparent hover:text-accent disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span>{submitting ? "Placing your order…" : "Place cash-on-delivery order"}</span>
            <span className="text-base transition-transform duration-150 group-hover:translate-x-1" aria-hidden="true">→</span>
          </button>
          <p className="text-center font-poppins text-[9px] uppercase tracking-[0.14em] text-muted">
            Your order is confirmed after submission · Payment on delivery
          </p>
        </form>

        <aside className="border border-border bg-surface p-5 sm:p-6 lg:sticky lg:top-24">
          <div className="flex items-center justify-between border-b border-border pb-5">
            <div>
              <p className="font-poppins text-[10px] uppercase tracking-[0.2em] text-muted">
                Your selection
              </p>
              <h2 className="mt-1 font-poppins text-sm font-semibold uppercase tracking-[0.1em] text-foreground">
                Order summary
              </h2>
            </div>
            <span className="border border-border px-2.5 py-1 font-poppins text-[9px] uppercase tracking-[0.12em] text-muted">
              {count} {count === 1 ? "item" : "items"}
            </span>
          </div>

          <ul className="divide-y divide-border">
            {items.map((item) => (
              <li key={item.productId} className="flex gap-3 py-4">
                <div className="size-[68px] shrink-0 overflow-hidden border border-border bg-background">
                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt="" className="h-full w-full object-contain p-2" />
                  ) : (
                    <div className="flex h-full items-center justify-center font-poppins text-[8px] uppercase tracking-widest text-muted">
                      VEIGIN
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-poppins text-xs font-medium leading-5 text-foreground">
                    {item.name}
                  </p>
                  <p className="mt-1 font-poppins text-[10px] uppercase tracking-[0.12em] text-muted">
                    Qty {item.quantity}
                  </p>
                </div>
                <p className="shrink-0 pt-0.5 font-anton text-xs text-foreground">
                  {money(item.price * item.quantity)}
                </p>
              </li>
            ))}
          </ul>

          <div className="space-y-3 border-t border-border pt-5 font-poppins text-xs">
            <div className="flex items-center justify-between text-muted">
              <span>Subtotal</span>
              <span className="font-anton text-sm text-foreground">{money(subtotal)}</span>
            </div>

            {autoDiscount > 0 && (
              <div className="flex items-center justify-between text-muted">
                <span>Automatic discount ({discountPercent}%)</span>
                <span className="font-anton text-sm text-accent">−{money(autoDiscount)}</span>
              </div>
            )}

            <div className="flex items-center justify-between text-muted">
              <span>Delivery</span>
              <span className="font-anton text-sm text-foreground">
                {chargedDelivery === 0 ? "FREE" : money(chargedDelivery)}
              </span>
            </div>

            <p className="text-[10px] leading-5 text-muted">
              {autoDiscount > 0
                ? "Your order qualifies for the automatic discount and free delivery."
                : `Automatic discount applies to orders of ${money(discountThreshold)} or more.`}
            </p>
          </div>

          <div className="mt-5 flex items-end justify-between border-t border-border pt-5">
            <div>
              <p className="font-poppins text-[10px] uppercase tracking-[0.18em] text-muted">
                Total due
              </p>
              <p className="mt-1 font-poppins text-[9px] uppercase tracking-[0.12em] text-muted">
                Pay on delivery
              </p>
            </div>
            <p className="font-anton text-2xl text-accent">{money(total)}</p>
          </div>

          <div className="mt-6 border-t border-border pt-4">
            <p className="font-poppins text-[9px] uppercase tracking-[0.14em] text-muted">
              Cash on delivery · 2–5 working days
            </p>
          </div>
        </aside>
      </div>
    </main>
  );
}
