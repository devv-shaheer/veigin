"use client";

import React from "react";
import { motion, useReducedMotion } from "motion/react";
import ProductCard from "@/components/ProductCard";
import type { Product } from "@/lib/products";

interface ProductGridProps {
  products: Product[];
}

export default function ProductGrid({ products }: ProductGridProps) {
  const reduced = useReducedMotion();
  const [hoveredIndex, setHoveredIndex] = React.useState<number | null>(null);

  return (
    <div className="product-grid grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
      {products.map((product, i) => (
        <motion.article
          key={product.id}
          className="relative"
          style={{
            filter: hoveredIndex !== null && hoveredIndex !== i && !reduced ? "blur(8px)" : "none",
            transition: "filter 200ms ease-out",
          }}
          onMouseEnter={() => !reduced && setHoveredIndex(i)}
          onMouseLeave={() => !reduced && setHoveredIndex(null)}
        >
          <ProductCard product={product} index={i} />
        </motion.article>
      ))}
    </div>
  );
}