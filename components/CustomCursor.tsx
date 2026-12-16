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
    let x = window.innerWidth / 2;
    let y = window.innerHeight / 2;
    let ringX = x;
    let ringY = y;
    let frame = 0;
    let visible = false;

    const move = (event: PointerEvent) => {
      x = event.clientX;
      y = event.clientY;
      visible = true;
      dotRef.current?.classList.add("is-visible");
      ringRef.current?.classList.add("is-visible");
    };
    const animate = () => {
      ringX += (x - ringX) * 0.22;
      ringY += (y - ringY) * 0.22;
      if (dotRef.current) dotRef.current.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%)`;
      if (ringRef.current) ringRef.current.style.transform = `translate3d(${ringX}px,${ringY}px,0) translate(-50%,-50%)`;
      frame = requestAnimationFrame(animate);
    };
    const over = (event: PointerEvent) => {
      const target = event.target;
      const interactive = target instanceof Element && !!target.closest("a,button,[role='button'],input,select,textarea,label");
      ringRef.current?.classList.toggle("is-hovering", interactive);
    };
    const leave = () => {
      visible = false;
      dotRef.current?.classList.remove("is-visible");
      ringRef.current?.classList.remove("is-visible");
    };

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerover", over, { passive: true });
    window.addEventListener("pointerout", over, { passive: true });
    window.addEventListener("blur", leave);
    frame = requestAnimationFrame(animate);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerover", over);
      window.removeEventListener("pointerout", over);
      window.removeEventListener("blur", leave);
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
