"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useSwordTransition } from "./SwordTransition";

const PIERCE = 8;
const SWORD_RATIO = 2.1;
const SWORD_MIN_W = 200;
const SWORD_MAX_W = 420;

export default function ExploreButton() {
  const router = useRouter();
  const { navigate } = useSwordTransition();

  const wrapRef = useRef<HTMLDivElement>(null);
  const swordRef = useRef<HTMLImageElement>(null);
  const [swordWidth, setSwordWidth] = useState(SWORD_MIN_W);

  useEffect(() => {
    router.prefetch("/products");
  }, [router]);

  const measureSword = useCallback(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const left = wrap.getBoundingClientRect().left;
    const calculated = Math.round((left + PIERCE) * SWORD_RATIO);
    const needed = Math.min(Math.max(calculated, SWORD_MIN_W), SWORD_MAX_W);
    setSwordWidth(needed);
  }, []);

  useLayoutEffect(() => {
    measureSword();
    window.addEventListener("resize", measureSword);
    return () => window.removeEventListener("resize", measureSword);
  }, [measureSword]);

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) {
      return;
    }
    e.preventDefault();
    const wrap = wrapRef.current;
    const sword = swordRef.current;
    if (wrap) {
      navigate("/products", { wrap, sword });
    }
  };

  return (
    <div ref={wrapRef} className="relative inline-block">
      <img
        ref={swordRef}
        src="/brand/sword.png"
        alt=""
        aria-hidden="true"
        draggable={false}
        className="pointer-events-none select-none absolute right-full top-1/2 z-10 hidden max-w-none sm:block"
        style={{
          width: swordWidth,
          height: "auto",
          marginRight: -PIERCE,
          transform: "translateY(-50%)",
        }}
      />
      <Link
        href="/products"
        onClick={handleClick}
        className="group inline-flex items-center rounded-sm border border-foreground px-6 py-3 font-price text-sm uppercase tracking-[0.14em] text-foreground transition-[background-color,color,transform] duration-150 ease-out hover:-translate-y-0.5 hover:bg-foreground hover:text-background focus-visible:bg-foreground focus-visible:text-background active:translate-y-0"
      >
        Explore the collection
        <svg
          className="ml-3 size-4 shrink-0 transition-transform duration-150 ease-out group-hover:translate-x-1"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          strokeLinecap="square"
          aria-hidden="true"
        >
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </Link>
    </div>
  );
}