export class PreorderError extends Error { constructor(message: string, public status = 400, public code = "PREORDER_ERROR") { super(message); } }
export function defaultDepositPence(category: unknown): number | null {
  const value = typeof category === "string" ? category.toLowerCase().replace(/[^a-z]/g, "") : "";
  if (["tshirt", "tshirts"].includes(value)) return 500;
  if (["jumper", "jumpers"].includes(value)) return 800;
  if (["hoodie", "hoodies"].includes(value)) return 1000;
  return null;
}
export function clothingDepositPence(product: { category?: unknown; preorderDepositPence?: unknown }): number | null {
  const fixed = defaultDepositPence(product.category);
  if (fixed !== null) return fixed;
  const value = product.preorderDepositPence;
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 50 && value <= 100000 ? value : null;
}
export function parseCustomDeposit(value: unknown): number | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 50 || value > 100000) throw new PreorderError("Enter a deposit between £0.50 and £1,000, with no more than two decimal places.");
  return value;
}
// Keep the existing policy: £5 UK delivery, free on physical item totals OVER £70.
export function preorderAmounts(priceInPounds: number, quantity: number, depositUnit: number) {
  const unitAmount = Math.round(priceInPounds * 100);
  if (!Number.isFinite(priceInPounds) || !Number.isSafeInteger(unitAmount) || unitAmount < 1 || !Number.isInteger(quantity) || quantity < 1 || quantity > 20 || !Number.isSafeInteger(depositUnit) || depositUnit < 50 || depositUnit >= unitAmount) throw new PreorderError("Check the price, quantity and deposit. The deposit must be smaller than the full item price.");
  const subtotal = unitAmount * quantity, depositAmount = depositUnit * quantity;
  const deliveryAmount = subtotal > 7000 ? 0 : 500;
  return { unitAmount, subtotal, depositAmount, deliveryAmount, total: subtotal + deliveryAmount, balanceAmount: subtotal - depositAmount + deliveryAmount };
}
export function matchingVariantValues(a: {size:string;color:string;stock:number;sku?:string|null}[], b: {size:string;color:string;stock:number;sku?:string|null}[]) {
  const key = (x: typeof a[number]) => JSON.stringify([x.size,x.color,x.stock,x.sku || null]);
  return JSON.stringify(a.map(key).sort()) === JSON.stringify(b.map(key).sort());
}
