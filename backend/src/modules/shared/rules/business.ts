export function resolveMemberTierByPoints(points: number): "silver" | "gold" | "platinum" | "diamond" {
  const safePts = Math.max(0, Number(points) || 0);
  if (safePts >= 3000) return "diamond";
  if (safePts >= 1500) return "platinum";
  if (safePts >= 500) return "gold";
  return "silver";
}

export function calculateCheckout<T extends { id: string; standardPrice: number; active: boolean }>(
  services: readonly T[],
  selectedIds: readonly string[],
  coupon: { type: "fixed" | "percent"; value: number; active: boolean } | null,
) {
  const items = services.filter((s) => s.active && selectedIds.includes(s.id));
  const subtotal = items.reduce((acc, cur) => acc + cur.standardPrice, 0);
  let discount = 0;
  if (coupon?.active) {
    discount = coupon.type === "fixed" ? Math.min(subtotal, coupon.value) : Math.round((subtotal * coupon.value) / 100);
  }
  return { items, subtotal, discount, total: Math.max(0, subtotal - discount) };
}
