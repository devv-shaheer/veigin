"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useCart } from "@/components/CartProvider";
import { IconBag } from "@/components/icons";

export default function CartBadge() {
  const { count, registerCartTarget } = useCart();
  return (
    <Link
      href="/cart"
      ref={registerCartTarget}
      aria-label="Cart"
      className="relative flex size-9 items-center justify-center text-bone transition-transform hover:scale-105 xl:size-10"
    >
      <IconBag className="size-6 xl:size-7" />
      {count > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center overflow-hidden bg-crimson px-1 font-mono text-[9px] text-bone">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={count}
              initial={{ y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -10, opacity: 0 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
            >
              {count}
            </motion.span>
          </AnimatePresence>
        </span>
      )}
    </Link>
  );
}