"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/components/CartProvider";
import type { Product, ProductMedia } from "@/lib/products";

const HOVER_SCALE = 0.9;
const MIN_SCALE = 1.08;
const HOVER_DELAY = 280;
const PAD = { x: 12, top: 64, bottom: 12 };

const SPRING = { stiffness: 260, damping: 30, mass: 0.8 };

function isRealUrl(url: string): boolean {
  return /^https?:\/\//i.test(url) || url.startsWith("/");
}

function MediaFrame({ media, name }: { media: ProductMedia[]; name: string }) {
  const first = media[0];
  if (first && isRealUrl(first.url)) {
    if (first.type === "video") {
      return (
        <video
          src={first.url}
          muted
          loop
          playsInline
          className="absolute inset-0 h-full w-full object-cover"
          aria-label={first.alt ?? name}
        />
      );
    }
    return (
      <img
        src={first.url}
        alt={first.alt ?? name}
        className="absolute inset-0 h-full w-full object-cover"
        loading="lazy"
      />
    );
  }
  return (
    <span className="absolute inset-0 flex items-center justify-center font-mono text-[10px] uppercase tracking-[0.3em] text-silver/50">
      PHOTO
    </span>
  );
}

export default function ProductCard({ product, index: _index }: { product: Product; index?: number }) {
  const reduced = useReducedMotion();
  const router = useRouter();
  const { addItem, addItemWithFly } = useCart();

  const slotRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rafRef = useRef<number | null>(null);
  const isTouch = useRef(false);

  const [isOpen, setIsOpen] = useState(false);
  const [xform, setXform] = useState({ scale: 1, x: 0, y: 0 });

  const outOfStock = !Number.isFinite(product.stock) || product.stock <= 0;

  // Detect touch hardware on first contact so hover logic stays off there.
  useEffect(() => {
    const markTouch = () => {
      isTouch.current = true;
    };
    window.addEventListener("touchstart", markTouch, { passive: true, once: true });
    return () => window.removeEventListener("touchstart", markTouch);
  }, []);

  const measure = useCallback(() => {
    const slot = slotRef.current;
    if (!slot) return;

    const rect = slot.getBoundingClientRect();
    const { width: cardWidth, height: cardHeight } = rect;
    if (cardWidth === 0 || cardHeight === 0) return;

    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const scale = Math.max(
      MIN_SCALE,
      Math.min(HOVER_SCALE, (vw - PAD.x * 2) / cardWidth, (vh - PAD.top - PAD.bottom) / cardHeight),
    );

    const scaledWidth = cardWidth * scale;
    const scaledHeight = cardHeight * scale;

    // Top-left of the scaled card if it were centred on the slot.
    let left = rect.left + cardWidth / 2 - scaledWidth / 2;
    let top = rect.top + cardHeight / 2 - scaledHeight / 2;

    // Nudge back inside the padded viewport bounds.
    const minLeft = PAD.x;
    const maxLeft = vw - PAD.x - scaledWidth;
    const minTop = PAD.top;
    const maxTop = vh - PAD.bottom - scaledHeight;

    if (left < minLeft) left = minLeft;
    if (left > maxLeft) left = maxLeft;
    if (top < minTop) top = minTop;
    if (top > maxTop) top = maxTop;

    // motion transform is relative to the slot, with origin at centre.
    setXform({
      scale,
      x: left - rect.left,
      y: top - rect.top,
    });
  }, []);

  const scheduleMeasure = useCallback(() => {
    if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(measure);
  }, [measure]);

  // Re-measure while open, and on scroll/resize.
  useEffect(() => {
    if (!isOpen) {
      setXform({ scale: 1, x: 0, y: 0 });
      return;
    }
    measure();
    window.addEventListener("scroll", scheduleMeasure, { passive: true });
    window.addEventListener("resize", scheduleMeasure);
    return () => {
      window.removeEventListener("scroll", scheduleMeasure);
      window.removeEventListener("resize", scheduleMeasure);
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    };
  }, [isOpen, measure, scheduleMeasure]);

  // Smooth border radius transition on open/close via xform scale change
  const borderRadius = useMemo(() => {
    return isOpen ? "20px" : "8px";
  }, [isOpen]);

  const clearTimer = useCallback(() => {
    if (timerRef.current != null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const openNow = useCallback(() => {
    clearTimer();
    setIsOpen(true);
  }, [clearTimer]);

  const close = useCallback(() => {
    clearTimer();
    setIsOpen(false);
  }, [clearTimer]);

  const handleMouseEnter = useCallback(() => {
    if (isTouch.current || outOfStock) return;
    if (reduced) {
      openNow();
      return;
    }
    clearTimer();
    timerRef.current = setTimeout(() => setIsOpen(true), HOVER_DELAY);
  }, [outOfStock, reduced, openNow, clearTimer]);

  const handleMouseLeave = useCallback(() => {
    if (isTouch.current) return;
    close();
  }, [close]);

  const handleFocus = useCallback(() => {
    openNow();
  }, [openNow]);

  const handleBlur = useCallback(
    (e: React.FocusEvent<HTMLElement>) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) close();
    },
    [close],
  );

  // Touch: first tap opens, a tap on the open card's link follows it.
  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLElement>) => {
      if (!isTouch.current) return;
      if (outOfStock) {
        e.preventDefault();
        return;
      }
      if (isOpen) return; // let the link / buttons work
      e.preventDefault();
      e.stopPropagation();
      openNow();
    },
    [isOpen, outOfStock, openNow],
  );

  // Touch: tapping outside an open card closes it.
  useEffect(() => {
    if (!isOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (!isTouch.current) return;
      if (slotRef.current && !slotRef.current.contains(e.target as Node)) close();
    };
    document.addEventListener("click", onDocClick);
    return () => document.removeEventListener("click", onDocClick);
  }, [isOpen, close]);

  const handleAddToCart = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      if (outOfStock) return;
      const first = product.media[0];
      const imageUrl = first && isRealUrl(first.url) && first.type !== "video" ? first.url : undefined;
      addItemWithFly(product, { from: e.currentTarget, quantity: 1, imageUrl });
    },
    [outOfStock, product, addItemWithFly],
  );

  const handleBuyNow = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      if (outOfStock) return;
      addItem(product, 1);
      router.push("/checkout");
    },
    [outOfStock, product, addItem, router],
  );

  return (
    <article
      className="product-card relative"
      data-open={isOpen}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onClick={handleClick}
    >
      {/* Unmoving slot: reserves layout space and is the measuring source. */}
      <div ref={slotRef} style={{ aspectRatio: "3 / 4" }} aria-hidden="true" />

      <motion.div
        className={`absolute inset-0 border bg-panel ${isOpen ? "border-accent" : "border-border"}`}
        style={{
          transformOrigin: "center center",
          borderRadius,
        }}
        animate={{ scale: xform.scale, x: xform.x, y: xform.y }}
        transition={reduced ? { duration: 0 } : { type: "spring", ...SPRING }}
      >
        <Link
          href={`/products/${product.slug}`}
          className="absolute inset-0 block focus:outline-none"
          aria-label={product.name}
        >
          <MediaFrame media={product.media} name={product.name} />
          <span
            className="pointer-events-none absolute right-0 top-0 z-10 block h-3 w-3 bg-accent"
            aria-hidden="true"
          />
        </Link>

        <AnimatePresence>
          {isOpen && (
            <motion.div
              key="panel"
              className="absolute bottom-0 left-0 right-0 z-20 border-t border-border bg-background/90 p-2"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={reduced ? { duration: 0 } : { duration: 0.18, ease: "easeOut" }}
            >
              <div className="mb-2 flex items-baseline justify-between gap-2">
                <h3 className="truncate font-name-face text-sm font-medium text-foreground">
                  {product.name}
                </h3>
                <span className="shrink-0 font-price text-sm text-accent">
                  PKR {product.price.toLocaleString("en-PK")}
                </span>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={outOfStock}
                  className={`flex-1 border px-2 py-1.5 font-price text-[9px] uppercase tracking-[0.14em] transition-colors ${
                    outOfStock
                      ? "cursor-not-allowed border-foreground/40 text-foreground/40 opacity-40"
                      : "border-foreground text-foreground hover:bg-foreground hover:text-background"
                  }`}
                >
                  {outOfStock ? "Sold out" : "Add to cart"}
                </button>
                <button
                  type="button"
                  onClick={handleBuyNow}
                  disabled={outOfStock}
                  className={`flex-1 px-2 py-1.5 font-price text-[9px] uppercase tracking-[0.14em] text-white transition-colors ${
                    outOfStock
                      ? "cursor-not-allowed bg-accent opacity-40"
                      : "bg-accent hover:opacity-90"
                  }`}
                >
                  Cop now!
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Resting label, dimmed while the card is open. */}
      <Link
        href={`/products/${product.slug}`}
        tabIndex={-1}
        aria-hidden={isOpen}
        className={`mt-3 block transition-opacity duration-300 ${
          isOpen ? "pointer-events-none opacity-0" : "opacity-100"
        }`}
      >
        <h3 className="font-display font-medium text-lg leading-tight text-foreground">
          {product.name}
        </h3>
        <div className="mt-1 flex items-baseline justify-between gap-2">
          <span className="font-price text-lg text-accent">
            PKR {product.price.toLocaleString("en-PK")}
          </span>
          {product.compareAtPrice != null && product.compareAtPrice > product.price && (
            <span className="font-display text-xs text-muted line-through">
              PKR {product.compareAtPrice.toLocaleString("en-PK")}
            </span>
          )}
        </div>
        <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.18em] text-muted">
          {product.categoryName ?? "Uncategorised"}
          {product.material ? ` · ${product.material}` : ""}
          {product.lengthLabel ? ` · ${product.lengthLabel}` : ""}
        </p>
      </Link>
    </article>
  );
}