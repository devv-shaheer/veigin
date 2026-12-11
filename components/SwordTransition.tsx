"use client";

import { createContext, useContext, useEffect, useRef, useCallback } from "react";
import { usePathname, useRouter } from "next/navigation";

const DURATION = 1000;
const EASING = "cubic-bezier(0.65, 0, 0.35, 1)";

interface SwordTransitionContextValue {
  navigate: (href: string, els: { wrap: HTMLElement; sword: HTMLElement | null }) => void;
}

const SwordTransitionContext = createContext<SwordTransitionContextValue | null>(null);

export function useSwordTransition(): SwordTransitionContextValue {
  const ctx = useContext(SwordTransitionContext);
  if (!ctx) throw new Error("useSwordTransition must be used within SwordTransitionProvider");
  return ctx;
}

interface PendingTransition {
  panel: HTMLDivElement;
  wrap: HTMLElement;
  pathname: string;
}

export function SwordTransitionProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const pendingRef = useRef<PendingTransition | null>(null);

  const navigate = useCallback(
    (href: string, els: { wrap: HTMLElement; sword: HTMLElement | null }) => {
      if (pendingRef.current) {
        router.push(href);
        return;
      }

      const prefersReducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (prefersReducedMotion) {
        router.push(href);
        return;
      }

      const wrapRect = els.wrap.getBoundingClientRect();
      const seamX = els.sword ? els.sword.getBoundingClientRect().left : wrapRect.left;
      const D = window.innerWidth - seamX + 2;

      const panel = document.createElement("div");
      panel.style.position = "fixed";
      panel.style.top = "0";
      panel.style.bottom = "0";
      panel.style.width = `${window.innerWidth + 8}px`;
      panel.style.left = `${seamX - (window.innerWidth + 8)}px`;
      panel.style.backgroundColor = "var(--color-background)";
      panel.style.borderRight = "1px solid var(--color-accent)";
      panel.style.zIndex = "9990";
      panel.style.pointerEvents = "none";
      panel.style.willChange = "transform";
      document.body.appendChild(panel);

      document.documentElement.classList.add("sword-transitioning");

      const keyframes: Keyframe[] = [
        { transform: "translateX(0)" },
        { transform: `translateX(${D}px)` },
      ];

      const timing: KeyframeAnimationOptions = {
        duration: DURATION,
        easing: EASING,
        fill: "forwards",
      };

      const wrapAnim = els.wrap.animate(keyframes, timing);
      const panelAnim = panel.animate(keyframes, timing);

      const newPathname = new URL(href, location.origin).pathname;
      pendingRef.current = { panel, wrap: els.wrap, pathname: newPathname };

      let navigationStarted = false;
      const onFinish = () => {
        if (navigationStarted) return;
        navigationStarted = true;
        router.push(href);
      };

      wrapAnim.onfinish = onFinish;
      panelAnim.onfinish = onFinish;

      const safetyTimer = window.setTimeout(() => {
        if (pendingRef.current) {
          wrapAnim.cancel();
          panelAnim.cancel();
          panel.remove();
          document.documentElement.classList.remove("sword-transitioning");
          pendingRef.current = null;
        }
      }, 5000);

      wrapAnim.oncancel = () => window.clearTimeout(safetyTimer);
      panelAnim.oncancel = () => window.clearTimeout(safetyTimer);
    },
    [router],
  );

  useEffect(() => {
    const pending = pendingRef.current;
    if (!pending) return;
    if (pathname !== pending.pathname) return;

    const waitFrames = () => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setTimeout(() => {
            if (pendingRef.current !== pending) return;
            const { panel } = pending;
            panel.animate(
              [{ opacity: 1 }, { opacity: 0 }],
              { duration: 350, easing: "ease-out", fill: "forwards" },
            ).onfinish = () => {
              panel.remove();
              document.documentElement.classList.remove("sword-transitioning");
              pendingRef.current = null;
            };
          }, 120);
        });
      });
    };

    waitFrames();
  }, [pathname]);

  useEffect(() => {
    return () => {
      if (pendingRef.current) {
        pendingRef.current.panel.remove();
        document.documentElement.classList.remove("sword-transitioning");
        pendingRef.current = null;
      }
    };
  }, []);

  return (
    <SwordTransitionContext.Provider value={{ navigate }}>
      {children}
    </SwordTransitionContext.Provider>
  );
}