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
      className="relative flex size-7 items-center justify-center text-bone xl:size-8"
    >
      <IconBag />
      {count > 0 && (
        <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center overflow-hidden bg-crimson px-1 font-mono text-[9px] text-bone">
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