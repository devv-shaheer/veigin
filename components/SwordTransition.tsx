"use client";

import { createContext, useCallback, useContext, useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";

type TransitionContextValue = {
  navigate: (href: string, els?: { wrap: HTMLElement; sword: HTMLElement | null }) => void;
};

const TransitionContext = createContext<TransitionContextValue | null>(null);
const DURATION = 460;
const EASE = "cubic-bezier(.76,0,.24,1)";

export function useSwordTransition() {
  const value = useContext(TransitionContext);
  if (!value) throw new Error("useSwordTransition must be used within SwordTransitionProvider");
  return value;
}

export function SwordTransitionProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const panelRef = useRef<HTMLDivElement | null>(null);
  const pendingPathRef = useRef<string | null>(null);
  const busyRef = useRef(false);

  const cleanup = useCallback(() => {
    panelRef.current?.remove();
    panelRef.current = null;
    pendingPathRef.current = null;
    busyRef.current = false;
    document.documentElement.classList.remove("veigin-transitioning");
  }, []);

  const navigate = useCallback((href: string) => {
    if (busyRef.current) return;
    const target = new URL(href, window.location.href);
    if (target.origin !== window.location.origin || target.pathname === pathname) {
      router.push(href);
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      router.push(href);
      return;
    }

    busyRef.current = true;
    pendingPathRef.current = target.pathname;
    const panel = document.createElement("div");
    panel.className = "veigin-page-wipe";
    panel.setAttribute("aria-hidden", "true");
    document.body.appendChild(panel);
    panelRef.current = panel;
    document.documentElement.classList.add("veigin-transitioning");

    const cover = panel.animate(
      [{ transform: "translate3d(-101%,0,0)" }, { transform: "translate3d(0,0,0)" }],
      { duration: DURATION, easing: EASE, fill: "forwards" },
    );
    cover.onfinish = () => router.push(href);

    window.setTimeout(() => {
      if (busyRef.current && pendingPathRef.current === target.pathname) {
        cleanup();
        router.push(href);
      }
    }, 3500);
  }, [cleanup, pathname, router]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname === pathname || url.hash && url.pathname === pathname) return;
      if (anchor.getAttribute("data-no-transition") === "true") return;
      event.preventDefault();
      event.stopPropagation();
      navigate(url.pathname + url.search + url.hash);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [navigate, pathname]);

  useEffect(() => {
    if (!busyRef.current || !panelRef.current || pendingPathRef.current !== pathname) return;
    const panel = panelRef.current;
    requestAnimationFrame(() => {
      panel.animate(
        [{ transform: "translate3d(0,0,0)" }, { transform: "translate3d(101%,0,0)" }],
        { duration: DURATION, easing: EASE, fill: "forwards" },
      ).onfinish = cleanup;
    });
  }, [cleanup, pathname]);

  useEffect(() => cleanup, [cleanup]);

  return <TransitionContext.Provider value={{ navigate }}>{children}</TransitionContext.Provider>;
}
