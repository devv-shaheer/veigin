"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/components/CartProvider";
import type { Product } from "@/lib/products";
import { cardImage } from "@/lib/mock-media";

const HOVER_SCALE = 0.9;
const MIN_SCALE = 1.08;
const HOVER_DELAY = 180;
const PAD = { x: 12, top: 64, bottom: 12 };

const SPRING = { stiffness: 260, damping: 30, mass: 0.8 };

// ─── Constants for the cream poster card ───────────────────────────────────
const WORD_COLOR = "var(--color-accent)";
const WORD_CENTER_Y = 0.32;
const WORD_FIT = 92;
const CHAR_EM = 0.34;
const LINE_HEIGHT = 0.86;
const WORD_MAX_H = 0.5;

const IMAGE_W = 0.68;
const IMAGE_CENTER_Y = 0.66;

const IMAGE_TILTS = [-14, 9, -7, 16, -21, 11, -4, 18];
const WORD_TILTS = [8, -10, 12, -7, 6, -13, 9, -5];
const TILT_ENABLED = true;

const SHOW_DETAIL = false;

function isRealUrl(url: string): boolean {
  return /^https?:\/\//i.test(url) || url.startsWith("/");
}

function cleanName(name: string): string {
  return name.replace(/^\s*sample\s*[-:]\s*/i, "").trim();
}

function splitWords(name: string): string[] {
  const words = name.toUpperCase().split(/\s+/);
  return words.slice(0, 2);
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
  const [imgError, setImgError] = useState(false);

  const outOfStock = !Number.isFinite(product.stock) || product.stock <= 0;

  // Image source (real or mock)
  const imageSrc = useMemo(() => {
    const first = product.media?.[0];
    if (!first) return null;
    // Use isRealUrl from lib/media.ts
    const isReal = /^https?:\/\//i.test(first.url) || first.url.startsWith("/");
    if (isReal && first.type !== "video") return first.url;
    return null;
  }, [product]);
  const hasImage = Boolean(imageSrc) && !imgError;

  // Clean name and word lines for the background word
  const cleanProductName = useMemo(() => cleanName(product.name), [product.name]);
  const wordLines = useMemo(() => splitWords(cleanProductName), [cleanProductName]);
  const longestLineLength = useMemo(
    () => Math.max(...wordLines.map((w) => w.length), 1),
    [wordLines]
  );

  // Font size calculation in cqw
  const wordFontSize = useMemo(() => {
    const lines = wordLines.length;
    const byWidth = WORD_FIT / (longestLineLength * CHAR_EM);
    const byHeight = (WORD_MAX_H * 133.33) / (lines * LINE_HEIGHT);
    return Math.min(byWidth, byHeight);
  }, [wordLines.length, longestLineLength]);

  // Tilts
  const imageTilt = useMemo(() => {
    if (!TILT_ENABLED) return 0;
    return IMAGE_TILTS[product.id % IMAGE_TILTS.length];
  }, [product.id]);

  const wordTilt = useMemo(() => {
    if (!TILT_ENABLED) return 0;
    return WORD_TILTS[product.id % WORD_TILTS.length];
  }, [product.id]);

  // Detect touch hardware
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

    let left = rect.left + cardWidth / 2 - scaledWidth / 2;
    let top = rect.top + cardHeight / 2 - scaledHeight / 2;

    const minLeft = PAD.x;
    const maxLeft = vw - PAD.x - scaledWidth;
    const minTop = PAD.top;
    const maxTop = vh - PAD.bottom - scaledHeight;

    if (left < minLeft) left = minLeft;
    if (left > maxLeft) left = maxLeft;
    if (top < minTop) top = minTop;
    if (top > maxTop) top = maxTop;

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

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    measure();
    window.addEventListener("scroll", scheduleMeasure, { passive: true });
    window.addEventListener("resize", scheduleMeasure);
    return () => {
      window.removeEventListener("scroll", scheduleMeasure);
      window.removeEventListener("resize", scheduleMeasure);
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      setXform({ scale: 1, x: 0, y: 0 });
    };
  }, [isOpen, measure, scheduleMeasure]);

  const borderRadius = useMemo(() => {
    return isOpen ? "20px" : "0px";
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

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLElement>) => {
      if (!isTouch.current) return;
      if (outOfStock) {
        e.preventDefault();
        return;
      }
      if (isOpen) return;
      e.preventDefault();
      e.stopPropagation();
      openNow();
    },
    [isOpen, outOfStock, openNow],
  );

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
      addItemWithFly(product, { from: e.currentTarget, quantity: 1, imageUrl: imageSrc ?? undefined });
    },
    [outOfStock, product, addItemWithFly, imageSrc],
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

  // Price display helper
  const formatPrice = (price: number) => `PKR ${price.toLocaleString("en-PK")}`;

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
        className={`absolute inset-0 border bg-card-bg ${isOpen ? "border-card-accent" : "border-transparent"}`}
        style={{
          transformOrigin: "center center",
          borderRadius,
          containerType: "inline-size",
          overflow: "hidden",
        }}
        animate={{ scale: xform.scale, x: xform.x, y: xform.y }}
        transition={reduced ? { duration: 0 } : { type: "spring", ...SPRING }}
      >
        <Link
          href={`/products/${product.slug}`}
          className="absolute inset-0 block focus:outline-none"
          aria-label={product.name}
        >
          {/* Crimson corner tab */}
          <span
            className="pointer-events-none absolute right-0 top-0 z-20 block h-[14px] w-[14px] bg-accent"
            aria-hidden="true"
          />

          {/* Background word (product name as graphic) */}
          <div
            className="absolute left-1/2 -translate-x-1/2 pointer-events-none select-none"
            style={{
              top: `${WORD_CENTER_Y * 100}%`,
              transform: `translate(-50%, -50%) rotate(${wordTilt}deg)`,
              fontSize: `${wordFontSize}cqw`,
              lineHeight: LINE_HEIGHT,
              fontFamily: 'var(--font-heading)',
              color: WORD_COLOR,
              letterSpacing: 0,
              textAlign: "center",
              whiteSpace: "nowrap",
            }}
            aria-hidden="true"
          >
            {wordLines.map((line, i) => (
              <div key={i} style={{ display: "block" }}>
                {line}
              </div>
            ))}
          </div>

          {/* Product image overlapping the word */}
          {hasImage && (
            <img
              // eslint-disable-next-line jsx-a11y/alt-text
              alt=""
              src={imageSrc!}
              draggable={false}
              loading="lazy"
              onError={() => setImgError(true)}
              style={{
                position: "absolute",
                left: "50%",
                top: `${IMAGE_CENTER_Y * 100}%`,
                transform: `translate(-50%, -50%) rotate(${imageTilt}deg)`,
                width: `${IMAGE_W * 100}%`,
                height: "auto",
                maxWidth: "100%",
                maxHeight: "100%",
                objectFit: "contain",
                zIndex: 10,
                pointerEvents: "none",
              }}
            />
          )}

          {/* Bottom info row */}
          <div
            className="absolute bottom-0 left-0 right-0 z-20 flex items-center justify-between gap-2 p-3 transition-opacity duration-200"
            style={{
              opacity: isOpen ? 0 : 1,
              color: "var(--color-ink)",
            }}
          >
            <div className="flex flex-col min-w-0">
              <span
                className="font-poppins text-[9px] uppercase tracking-[0.2em] truncate"
                style={{ color: "rgba(21,19,18,0.6)" }}
              >
                {product.categoryName ?? "Uncategorised"}
              </span>
              {SHOW_DETAIL && product.material && (
                <span
                  className="font-poppins text-[9px] uppercase tracking-[0.2em] truncate"
                  style={{ color: "rgba(21,19,18,0.6)" }}
                >
                  {product.material}
                </span>
              )}
            </div>
            <div className="flex items-baseline gap-2 shrink-0" style={{ fontFamily: "var(--font-anton)" }}>
              {product.compareAtPrice != null && product.compareAtPrice > product.price && (
                <span className="text-[12px] line-through" style={{ color: "rgba(21,19,18,0.4)" }}>
                  {formatPrice(product.compareAtPrice)}
                </span>
              )}
              <span className="text-[12px]" style={{ color: "var(--color-accent)" }}>
                {formatPrice(product.price)}
              </span>
            </div>
          </div>
        </Link>

        {/* Action panel */}
        <AnimatePresence>
          {isOpen && (
            <motion.div
              key="panel"
              className="absolute bottom-0 left-0 right-0 z-30 border-t p-2"
              style={{
                backgroundColor: "var(--color-cream)",
                borderColor: "rgba(21,19,18,0.15)",
              }}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={reduced ? { duration: 0 } : { duration: 0.18, ease: "easeOut" }}
            >
              <div className="mb-2 flex items-baseline justify-between gap-2">
                <h3
                  className="truncate"
                  style={{
                    fontFamily: 'var(--font-heading)',
                    fontSize: "clamp(14px, 3.5cqw, 20px)",
                    fontWeight: 400,
                    color: "var(--color-ink)",
                    lineHeight: 1.1,
                  }}
                >
                  {cleanProductName}
                </h3>
                <span className="shrink-0" style={{ fontFamily: "var(--font-anton)", color: "var(--color-accent)", fontSize: "clamp(12px, 3cqw, 16px)" }}>
                  {formatPrice(product.price)}
                </span>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={outOfStock}
                  className="flex-1 border px-2 py-1.5 transition-colors"
                  style={{
                    fontFamily: "var(--font-anton)",
                    fontSize: "9px",
                    textTransform: "uppercase",
                    letterSpacing: "0.14em",
                    borderColor: outOfStock ? "rgba(21,19,18,0.4)" : "var(--color-ink)",
                    color: outOfStock ? "rgba(21,19,18,0.4)" : "var(--color-ink)",
                    backgroundColor: "transparent",
                    opacity: outOfStock ? 0.4 : 1,
                  }}
                  onMouseEnter={(e) => {
                    if (!outOfStock) {
                      e.currentTarget.style.backgroundColor = "var(--color-ink)";
                      e.currentTarget.style.color = "var(--color-cream)";
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!outOfStock) {
                      e.currentTarget.style.backgroundColor = "transparent";
                      e.currentTarget.style.color = "var(--color-ink)";
                    }
                  }}
                >
                  {outOfStock ? "Sold out" : "Add to cart"}
                </button>
                <button
                  type="button"
                  onClick={handleBuyNow}
                  disabled={outOfStock}
                  className="flex-1 px-2 py-1.5 transition-colors"
                  style={{
                    fontFamily: "var(--font-anton)",
                    fontSize: "9px",
                    textTransform: "uppercase",
                    letterSpacing: "0.14em",
                    color: "var(--color-cream)",
                    backgroundColor: outOfStock ? "rgba(223,25,63,0.4)" : "var(--color-accent)",
                    borderColor: outOfStock ? "rgba(223,25,63,0.4)" : "var(--color-accent)",
                    opacity: outOfStock ? 0.4 : 1,
                  }}
                  onMouseEnter={(e) => {
                    if (!outOfStock) {
                      e.currentTarget.style.backgroundColor = "rgba(223,25,63,0.85)";
                      e.currentTarget.style.borderColor = "rgba(223,25,63,0.85)";
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!outOfStock) {
                      e.currentTarget.style.backgroundColor = "var(--color-accent)";
                      e.currentTarget.style.borderColor = "var(--color-accent)";
                    }
                  }}
                >
                  Cop now!
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </article>
  );
}