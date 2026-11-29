import ProductCard from "@/components/ProductCard";
import CategorySections from "@/components/CategorySections";
import { getAllProducts } from "@/lib/products";
import type { ProductFilters } from "@/lib/products";

export default async function ProductsView({
  title,
  filters = {},
  grouped = false,
}: {
  title: string;
  filters?: ProductFilters;
  grouped?: boolean;
}) {
  const products = await getAllProducts(filters);
  return (
    <main className="mx-auto w-full max-w-[1400px] px-4 py-10">
      <div className="mb-8 flex items-end justify-between gap-4">
        <h1 className="font-heading text-5xl leading-tight text-foreground tracking-[0.03em] sm:text-6xl">
          {title}<span className="text-accent" aria-hidden="true">.</span>
        </h1>
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted">
          {products.length} {products.length === 1 ? "piece" : "pieces"}
        </p>
      </div>
      {products.length === 0 ? (
        <p className="font-poppins text-sm text-muted">No products found.</p>
      ) : grouped ? (
        <CategorySections products={products} />
      ) : (
        <div className="product-grid grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
          {products.map((p, i) => (
            <ProductCard key={p.id} product={p} index={i} />
          ))}
        </div>
      )}
    </main>
  );
}