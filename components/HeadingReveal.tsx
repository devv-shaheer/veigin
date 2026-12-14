"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";

interface HeadingRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  stagger?: number;
}

export default function HeadingReveal({
  children,
  className,
  delay = 0,
  stagger = 0.03,
}: HeadingRevealProps) {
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
      { threshold: 0.3, rootMargin: "0px 0px -10% 0px" }
    );

    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [reduced]);

  // Split children into characters
  const childArray = Array.isArray(children) ? children : [children];
  const textContent = childArray
    .map((child) =>
      typeof child === "string"
        ? child
        : (child as React.ReactElement<{ children?: React.ReactNode }>)?.props?.children || ""
    )
    .join("");

  const chars = textContent.split("");

  if (reduced || !isVisible) {
    return (
      <div ref={ref} className={className} style={{ opacity: 1 }}>
        {children}
      </div>
    );
  }

  return (
    <div ref={ref} className={className} style={{ opacity: 1 }}>
      <span style={{ display: "inline-block" }}>
        {chars.map((char, i) => (
          <motion.span
            key={i}
            style={{ display: "inline-block" }}
            initial={{ opacity: 0, rotateX: 90, transformOrigin: "center bottom" }}
            animate={{ opacity: 1, rotateX: 0 }}
            transition={{
              type: "spring",
              stiffness: 400,
              damping: 30,
              mass: 0.6,
              delay: delay + i * stagger,
            }}
          >
            {char === " " ? " " : char}
          </motion.span>
        ))}
      </span>
    </div>
  );
}
