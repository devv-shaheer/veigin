import type { Product } from "@/lib/products";
import ProductCard from "@/components/ProductCard";

type Props = {
  products: Product[];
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
        <section
          key={slug}
          id={slug}
          className="scroll-mt-24"
          aria-labelledby={`${slug}-heading`}
        >
          <div className="mb-6 flex items-end justify-between gap-4 border-b border-border">
            <h2
              id={`${slug}-heading`}
              className="font-heading text-4xl sm:text-5xl tracking-[0.03em] text-foreground"
            >
              {name}<span className="text-accent" aria-hidden="true">.</span>
            </h2>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted">
              {items.length} {items.length === 1 ? "piece" : "pieces"}
            </p>
          </div>
          <div className="product-grid grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
            {items.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}