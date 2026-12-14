"use client";

import { motion, useInView } from "motion/react";
import { useRef } from "react";
import type { Product } from "@/lib/products";
import ProductCard from "@/components/ProductCard";

type Props = {
  products: Product[];
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.05 } },
};

const sectionVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.23, 1, 0.32, 1] as const },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: [0.23, 1, 0.32, 1] as const },
  },
};

export default function CategorySections({ products }: Props) {
  const groups = new Map<string, { name: string; slug: string; items: Product[] }>();

  for (const product of products) {
    const slug = product.categorySlug ?? "other";
    const name = product.categoryName ?? "Other";
    if (!groups.has(slug)) {
      groups.set(slug, { name, slug, items: [] });
    }
    groups.get(slug)!.items.push(product);
  }

  return (
    <div className="mt-12 space-y-20">
      {Array.from(groups.values()).map(({ name, slug, items }) => (
        <CategorySection key={slug} name={name} slug={slug} items={items} />
      ))}
    </div>
  );
}

function CategorySection({ name, slug, items }: { name: string; slug: string; items: Product[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-20% 0px" });

  return (
    <motion.section
      ref={ref}
      id={slug}
      className="scroll-mt-24"
      aria-labelledby={`${slug}-heading`}
      variants={sectionVariants}
      initial="hidden"
      animate={isInView ? "visible" : "hidden"}
    >
      <div className="mb-6 flex items-end justify-between gap-4 border-b border-border">
        <motion.h2
          id={`${slug}-heading`}
          className="font-heading text-4xl sm:text-5xl tracking-[0.03em] text-foreground"
          variants={itemVariants}
        >
          {name}<span className="text-accent" aria-hidden="true">.</span>
        </motion.h2>
        <motion.p
          className="font-mono text-xs uppercase tracking-[0.18em] text-muted"
          variants={itemVariants}
        >
          {items.length} {items.length === 1 ? "piece" : "pieces"}
        </motion.p>
      </div>
      <motion.div
        className="product-grid grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4"
        variants={containerVariants}
        initial="hidden"
        animate={isInView ? "visible" : "hidden"}
      >
        {items.map((p, i) => (
          <motion.article key={p.id} variants={itemVariants}>
            <ProductCard product={p} index={i} />
          </motion.article>
        ))}
      </motion.div>
    </motion.section>
  );
}