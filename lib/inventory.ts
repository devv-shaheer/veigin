export const LOW_STOCK_THRESHOLD = 5;

export type ProductAvailability = "available" | "sold_out" | "archived";

export function deriveAvailability(stock: number, currentAvailability?: string | null): ProductAvailability {
  if (currentAvailability === "archived") return "archived";
  return stock > 0 ? "available" : "sold_out";
}
