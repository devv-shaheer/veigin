"use client";

import { useEffect, useRef } from "react";

export default function CustomCursor() {
  const dotRef = useRef<HTMLSpanElement>(null);
  const ringRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!finePointer.matches || reducedMotion.matches) return;

    document.documentElement.classList.add("veigin-custom-cursor");

    let targetX = 0;
    let targetY = 0;
    let ringX = 0;
    let ringY = 0;
    let frame: number | null = null;

    const animateRing = () => {
      ringX += (targetX - ringX) * 0.24;
      ringY += (targetY - ringY) * 0.24;

      if (ringRef.current) {
        ringRef.current.style.transform =
          `translate3d(${ringX}px,${ringY}px,0) translate(-50%,-50%)`;
      }

      const dx = targetX - ringX;
      const dy = targetY - ringY;
      if (dx * dx + dy * dy > 0.16) {
        frame = requestAnimationFrame(animateRing);
      } else {
        ringX = targetX;
        ringY = targetY;
        frame = null;
      }
    };

    const move = (event: PointerEvent) => {
      targetX = event.clientX;
      targetY = event.clientY;

      if (dotRef.current) {
        dotRef.current.style.transform =
          `translate3d(${targetX}px,${targetY}px,0) translate(-50%,-50%)`;
        dotRef.current.classList.add("is-visible");
      }
      ringRef.current?.classList.add("is-visible");

      if (frame === null) {
        ringX = ringX || targetX;
        ringY = ringY || targetY;
        frame = requestAnimationFrame(animateRing);
      }
    };

    const over = (event: PointerEvent) => {
      const target = event.target;
      const interactive =
        target instanceof Element &&
        !!target.closest("a,button,[role='button'],input,select,textarea,label");
      ringRef.current?.classList.toggle("is-hovering", interactive);
    };

    const leave = () => {
      dotRef.current?.classList.remove("is-visible");
      ringRef.current?.classList.remove("is-visible");
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
    };

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerover", over, { passive: true });
    window.addEventListener("blur", leave);
    window.addEventListener("pointerleave", leave);
    frame = null;

    return () => {
      if (frame !== null) cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerover", over);
      window.removeEventListener("blur", leave);
      window.removeEventListener("pointerleave", leave);
      document.documentElement.classList.remove("veigin-custom-cursor");
    };
  }, []);

  return (
    <>
      <span ref={dotRef} className="veigin-cursor-dot" aria-hidden="true" />
      <span ref={ringRef} className="veigin-cursor-ring" aria-hidden="true" />
    </>
  );
}
