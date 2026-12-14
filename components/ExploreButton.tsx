"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, forwardRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useSwordTransition } from "./SwordTransition";

const PIERCE = 8;
const SWORD_RATIO = 2.1;
const SWORD_MIN_W = 200;
const SWORD_MAX_W = 420;

// Gothic Sword SVG - red and black, attached at left edge of button gap
const GothicSword = forwardRef<SVGSVGElement, { width: number; className?: string; style?: React.CSSProperties }>(({ width, className, style }, ref) => (
  <svg
    ref={ref}
    width={width}
    height={Math.round(width / 2.1)}
    viewBox="0 0 210 100"
    fill="none"
    aria-hidden="true"
    className={className}
    style={{ transformOrigin: "right center", ...style }}
  >
    <defs>
      <linearGradient id="bladeGradient" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#1a1a19" />
        <stop offset="50%" stopColor="#2a2a29" />
        <stop offset="100%" stopColor="#1a1a19" />
      </linearGradient>
      <linearGradient id="fullerGradient" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#df193f" />
        <stop offset="50%" stopColor="#a0102d" />
        <stop offset="100%" stopColor="#df193f" />
      </linearGradient>
      <linearGradient id="guardGradient" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#df193f" />
        <stop offset="50%" stopColor="#a0102d" />
        <stop offset="100%" stopColor="#df193f" />
      </linearGradient>
      <linearGradient id="gripGradient" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#1a1a19" />
        <stop offset="50%" stopColor="#0f0f0f" />
        <stop offset="100%" stopColor="#1a1a19" />
      </linearGradient>
      <filter id="swordGlow" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="1.5" result="blur" />
        <feMerge>
          <feMergeNode in="blur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>
    {/* Blade - long, elegant gothic blade */}
    <path
      d="M10 50 L190 50 L185 48 L180 50 L185 52 Z"
      fill="url(#bladeGradient)"
      stroke="#df193f"
      strokeWidth="0.5"
      filter="url(#swordGlow)"
    />
    {/* Central fuller/blood groove - crimson */}
    <path
      d="M25 50 L160 50 L158 49 L160 48 L158 47 L160 46 L25 46 Z"
      fill="url(#fullerGradient)"
      opacity="0.9"
    />
    {/* Crossguard - ornate gothic style */}
    <g filter="url(#swordGlow)">
      <rect x="10" y="40" width="8" height="20" rx="1" fill="url(#guardGradient)" />
      <rect x="12" y="38" width="4" height="24" rx="0.5" fill="#df193f" opacity="0.8" />
      {/* Guard decorations - fleur-de-lis style */}
      <path d="M10 40 L8 35 L12 35 Z" fill="#df193f" />
      <path d="M18 40 L20 35 L16 35 Z" fill="#df193f" />
      <path d="M10 60 L8 65 L12 65 Z" fill="#df193f" />
      <path d="M18 60 L20 65 L16 65 Z" fill="#df193f" />
      {/* Center gem on guard */}
      <ellipse cx="14" cy="50" rx="2.5" ry="4" fill="#fff" opacity="0.2" />
      <ellipse cx="14" cy="50" rx="1.5" ry="2.5" fill="#df193f" opacity="0.9" />
    </g>
    {/* Grip - wrapped leather look */}
    <rect x="0" y="44" width="12" height="12" rx="1" fill="url(#gripGradient)" />
    <rect x="0" y="46" width="12" height="8" fill="#0f0f0f" opacity="0.5" />
    {/* Pommel - gothic skull/crown */}
    <g>
      <ellipse cx="6" cy="50" rx="6" ry="7" fill="url(#gripGradient)" stroke="#df193f" strokeWidth="0.5" />
      <ellipse cx="6" cy="48" rx="4" ry="3" fill="#df193f" opacity="0.3" />
      <ellipse cx="6" cy="52" rx="3" ry="2" fill="#1a1a19" />
    </g>
  </svg>
));
GothicSword.displayName = "GothicSword";

export default function ExploreButton() {
  const router = useRouter();
  const { navigate } = useSwordTransition();

  const wrapRef = useRef<HTMLDivElement>(null);
  const swordRef = useRef<SVGSVGElement>(null);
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
    const sword = swordRef.current as unknown as HTMLElement;
    if (wrap) {
      navigate("/products", { wrap, sword });
    }
  };

  return (
    <div ref={wrapRef} className="relative inline-block">
      <GothicSword
        ref={swordRef}
        width={swordWidth}
        className="pointer-events-none select-none absolute right-full top-1/2 z-10 hidden max-w-none sm:block"
        style={{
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