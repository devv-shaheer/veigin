"use client";

import Link from "next/link";
import { useCart } from "@/components/CartProvider";

function money(value: number) {
  return "PKR " + value.toLocaleString("en-PK");
}

export default function CartPage() {
  const { items, removeItem, updateQty, subtotal, count } = useCart();

  return (
    <main className="mx-auto w-full max-w-[1400px] px-4 pb-20 pt-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <p className="font-poppins text-[10px] uppercase tracking-[0.28em] text-muted">Your selection</p>
          <h1 className="mt-2 font-display text-4xl font-light tracking-tight text-foreground sm:text-6xl">Shopping cart<span className="text-accent">.</span></h1>
        </div>
        <p className="font-poppins text-xs uppercase tracking-[0.16em] text-muted">{count} {count === 1 ? "item" : "items"}</p>
      </div>

      {items.length === 0 ? (
        <section className="mx-auto flex max-w-xl flex-col items-center py-24 text-center">
          <span className="mb-6 block h-px w-14 bg-accent" />
          <h2 className="font-display text-3xl font-light text-foreground">Nothing here yet.</h2>
          <p className="mt-3 max-w-sm font-poppins text-sm leading-7 text-muted">Your next favourite piece is probably one click away. Take another look around.</p>
          <Link href="/products" className="mt-8 border border-foreground px-8 py-3 font-poppins text-xs uppercase tracking-[0.18em] text-foreground transition-colors hover:bg-foreground hover:text-background">Explore the collection</Link>
        </section>
      ) : (
        <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
          <section aria-label="Cart items" className="border-y border-border">
            <div className="hidden grid-cols-[minmax(0,1fr)_120px_110px_100px] gap-4 border-b border-border py-3 font-poppins text-[9px] uppercase tracking-[0.2em] text-muted sm:grid">
              <span>Product</span><span>Price</span><span>Quantity</span><span className="text-right">Total</span>
            </div>
            <ul className="divide-y divide-border">
              {items.map((item) => (
                <li key={item.productId} className="grid grid-cols-[76px_minmax(0,1fr)] gap-4 py-5 sm:grid-cols-[88px_minmax(0,1fr)_120px_110px_100px] sm:items-center sm:gap-5">
                  <Link href={"/products/" + item.slug} className="relative block aspect-[3/4] overflow-hidden border border-border bg-surface">
                    {item.imageUrl ? <img src={item.imageUrl} alt="" className="h-full w-full object-contain p-2" /> : <span className="flex h-full items-center justify-center font-poppins text-[8px] uppercase tracking-widest text-muted">VEIGIN</span>}
                  </Link>
                  <div className="min-w-0">
                    <Link href={"/products/" + item.slug} className="font-poppins text-sm font-medium text-foreground transition-colors hover:text-accent">{item.name}</Link>
                    <p className="mt-1 font-poppins text-[10px] uppercase tracking-[0.15em] text-muted">In stock · Ready to ship</p>
                    <button type="button" onClick={() => removeItem(item.productId)} className="mt-3 font-poppins text-[9px] uppercase tracking-[0.16em] text-muted underline decoration-border underline-offset-4 hover:text-accent">Remove</button>
                    <p className="mt-2 font-anton text-xs text-accent sm:hidden">{money(item.price)}</p>
                  </div>
                  <span className="hidden font-anton text-sm text-foreground sm:block">{money(item.price)}</span>
                  <div className="flex w-fit items-center border border-border">
                    <button type="button" onClick={() => updateQty(item.productId, item.quantity - 1)} className="px-3 py-2 text-sm text-foreground hover:bg-surface" aria-label={"Decrease " + item.name + " quantity"}>−</button>
                    <span className="min-w-8 text-center font-poppins text-xs text-foreground">{item.quantity}</span>
                    <button type="button" onClick={() => updateQty(item.productId, item.quantity + 1)} disabled={item.quantity >= item.stock} className="px-3 py-2 text-sm text-foreground hover:bg-surface disabled:opacity-30" aria-label={"Increase " + item.name + " quantity"}>+</button>
                  </div>
                  <span className="hidden text-right font-anton text-sm text-foreground sm:block">{money(item.price * item.quantity)}</span>
                  <span className="col-start-2 font-anton text-sm text-foreground sm:hidden">{money(item.price * item.quantity)}</span>
                </li>
              ))}
            </ul>
            <Link href="/products" className="my-5 inline-flex font-poppins text-[10px] uppercase tracking-[0.16em] text-muted transition-colors hover:text-accent">← Continue shopping</Link>
          </section>

          <aside className="border border-border bg-surface p-6 sm:p-7 lg:sticky lg:top-24">
            <p className="font-poppins text-[10px] uppercase tracking-[0.24em] text-muted">Order summary</p>
            <div className="mt-6 space-y-4 font-poppins text-xs">
              <div className="flex justify-between text-foreground"><span>Subtotal</span><span className="font-anton text-sm">{money(subtotal)}</span></div>
              <div className="flex justify-between text-muted"><span>Delivery</span><span>Calculated at checkout</span></div>
              <div className="border-t border-border pt-4">
                <div className="flex items-center justify-between text-foreground"><span className="uppercase tracking-[0.14em]">Items total</span><span className="font-anton text-xl text-accent">{money(subtotal)}</span></div>
                <p className="mt-2 text-[10px] leading-5 text-muted">Delivery charges and eligible automatic discounts are calculated from the store's current settings at checkout.</p>
              </div>
            </div>
            <Link href="/checkout" className="mt-7 block border border-accent bg-accent px-6 py-4 text-center font-poppins text-[11px] font-medium uppercase tracking-[0.2em] text-white transition-colors hover:bg-transparent hover:text-accent">Proceed to checkout <span aria-hidden="true">→</span></Link>
            <p className="mt-4 text-center font-poppins text-[9px] uppercase tracking-[0.14em] text-muted">Secure checkout · Delivery across Pakistan</p>
          </aside>
        </div>
      )}
    </main>
  );
}
