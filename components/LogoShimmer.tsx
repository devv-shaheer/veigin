"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import Logo from "./Logo";

export default function LogoShimmer({
  className,
  priority,
}: { className?: string; priority?: boolean }) {
  const reduced = !!useReducedMotion();
  const [isVisible, setIsVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reduced) {
      setIsVisible(true);
      return;
    }
    // Use setTimeout to avoid synchronous setState in effect
    const id = setTimeout(() => setIsVisible(true), 0);
    return () => clearTimeout(id);
  }, [reduced]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setIsVisible(true);
            observer.disconnect();
          }
        }
      },
      { threshold: 0.5 }
    );

    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [reduced]);

  return (
    <div
      ref={ref}
      className={`relative inline-block ${className}`}
      style={{ isolation: "isolate" }}
    >
      <Logo priority={priority} className="relative z-10" />
      {!reduced && isVisible && (
        <motion.div
          className="absolute inset-0 -z-10 pointer-events-none"
          style={{
            background:
              "linear-gradient(110deg, transparent 0%, transparent 40%, rgba(220, 20, 60, 0.15) 50%, transparent 60%, transparent 100%)",
            backgroundSize: "200% 100%",
          }}
          animate={{ backgroundPosition: ["200% 0", "-200% 0"] }}
          transition={{
            duration: 3,
            ease: "linear",
            repeat: Infinity,
            repeatDelay: 2,
          }}
          aria-hidden="true"
        />
      )}
    </div>
  );
}