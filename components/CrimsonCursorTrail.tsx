"use client";

import { useEffect, useRef } from "react";
import { motion, useMotionValue, useSpring, useReducedMotion } from "motion/react";

export default function CrimsonCursorTrail() {
  const reduced = useReducedMotion();
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const springConfig = { damping: 25, stiffness: 400 };
  const springX = useSpring(mouseX, springConfig);
  const springY = useSpring(mouseY, springConfig);

  useEffect(() => {
    if (reduced) return;
    const handleMouseMove = (e: MouseEvent) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [mouseX, mouseY, reduced]);

  if (reduced) return null;

  return (
    <motion.div
      className="pointer-events-none fixed inset-0 z-[100]"
      style={{
        x: springX,
        y: springY,
      }}
    >
      <svg
        className="absolute left-0 top-0 size-8 -translate-x-1/2 -translate-y-1/2"
        viewBox="0 0 24 24"
        fill="none"
      >
        <defs>
          <radialGradient id="cursorGlow">
            <stop offset="0%" stopColor="#df193f" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#df193f" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="12" cy="12" r="10" fill="url(#cursorGlow)" />
        <circle cx="12" cy="12" r="2" fill="#df193f" />
      </svg>
    </motion.div>
  );
}
