import { productPreorderLock } from "@/lib/clothingPreorderStock";
import "server-only";
import Stripe from "stripe";
import { NewsInputError } from "@/lib/news";
import { prisma } from "@/lib/prisma";
import { clothingPreorderAudience } from "@/lib/clothingPreorders";
import { clothingDepositPence, preorderAmounts, PreorderError } from "@/lib/clothingPreorderPricing";

export function preorderStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new PreorderError("Payments are temporarily unavailable.", 503);
  return new Stripe(key, { apiVersion: "2026-01-28.clover" });
}
export function preorderSiteUrl() {
  const raw = process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_DOMAIN || "http://localhost:3000";
  const url = new URL(raw);
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) throw new PreorderError("Payment return address is unavailable.", 503);
  return url.origin;
}
const include = { order: { include: { items: true } } } as const;
export async function createPreorder(user: { id: string; email: string }, input: Record<string, unknown>) {
  const { productId, variantId, quantity, requestId } = input;
  if (typeof productId !== "string" || productId.length > 200 || typeof variantId !== "string" || variantId.length > 200 || typeof requestId !== "string" || !/^[a-f0-9-]{36}$/i.test(requestId) || !Number.isInteger(quantity) || Number(quantity) < 1 || Number(quantity) > 20) throw new PreorderError("Choose a valid item, option and quantity.");
  const previous = await prisma.clothingPreorder.findUnique({ where: { requestId }, include });
  function checked(row: NonNullable<typeof previous>) {
    if (row.order.userId !== user.id || row.productId !== productId || row.variantId !== variantId || row.quantity !== quantity) throw new PreorderError("This checkout request belongs to different options. Please try again.", 409, "PREORDER_RESTART");
    return row;
  }
  if (previous) return checked(previous);
  try {
    return await prisma.$transaction(async tx => {
      await productPreorderLock(tx, productId);
      const existing = await tx.clothingPreorder.findUnique({ where: { requestId }, include });
      if (existing) return checked(existing);
      const product = await tx.product.findFirst({ where: { id: productId, isPublished: true, deletedAt: null }, include: { variants: true } });
      if (!product || !clothingPreorderAudience(product.tags)) throw new PreorderError("This item is not available for pre-order.", 404);
      if (!product.deliveryInformation?.trim()) throw new PreorderError("Delivery information must be confirmed before this item opens for deposits.");
      const deposit = clothingDepositPence(product);
      if (deposit === null) throw new PreorderError("The deposit amount has not been set for this item.");
      const amounts = preorderAmounts(product.salePrice !== null && product.salePrice < product.price ? product.salePrice : product.price, Number(quantity), deposit);
      const variant = product.variants.find(row => row.id === variantId);
      if (!variant) throw new PreorderError("Choose an available size and colour.");
      const reserved = await tx.productVariant.updateMany({ where: { id: variant.id, productId, stock: { gte: Number(quantity) } }, data: { stock: { decrement: Number(quantity) } } });
      if (reserved.count !== 1) throw new PreorderError("That quantity is no longer available. Refresh the item and try again.", 409);
      const order = await tx.order.create({ data: {
        userId: user.id, email: user.email, amount: amounts.total, currency: "gbp", productType: "clothing", productId, variantId, quantity: Number(quantity), status: "pending",
        items: { create: [{ productType: "clothing", productId, variantId, title: `${product.name} — ${variant.size} / ${variant.color}`, quantity: Number(quantity), unitAmount: amounts.unitAmount }] },
        preorder: { create: { requestId, productId, variantId, quantity: Number(quantity), depositAmount: amounts.depositAmount, deliveryAmount: amounts.deliveryAmount, deliveryInformation: product.deliveryInformation } },
      } });
      return tx.clothingPreorder.findUniqueOrThrow({ where: { orderId: order.id }, include });
    }, { maxWait: 10000, timeout: 15000 });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      const existing = await prisma.clothingPreorder.findUnique({ where: { requestId }, include });
      if (existing) return checked(existing);
    }
    throw error;
  }
}

type PreorderRow = Awaited<ReturnType<typeof createPreorder>>;
function sessionParams(row: PreorderRow, stage: "deposit" | "balance"): Stripe.Checkout.SessionCreateParams {
  const site = preorderSiteUrl(), item = row.order.items[0];
  const balance = row.order.amount - row.depositAmount;
  const remainingItems = balance - row.deliveryAmount;
  return {
    mode: "payment", payment_method_types: ["card"], customer_email: row.order.email || undefined,
    client_reference_id: row.orderId,
    metadata: { preorderOrderId: row.orderId, preorderStage: stage },
    line_items: [{ quantity: 1, price_data: { currency: "gbp", unit_amount: stage === "deposit" ? row.depositAmount : remainingItems, product_data: { name: `${stage === "deposit" ? "Pre-order deposit" : "Pre-order balance"}: ${item.title}`.slice(0, 240), description: `${item.quantity} item(s). ${stage === "deposit" ? `Full order £${(row.order.amount/100).toFixed(2)}, including delivery. Remaining £${(balance/100).toFixed(2)} is payable before dispatch.` : `Deposit already paid: £${(row.depositAmount/100).toFixed(2)}. This pays the remaining item balance.`}` } } }],
    ...(stage === "balance" ? { shipping_address_collection: { allowed_countries: ["GB"] }, shipping_options: [{ shipping_rate_data: { type: "fixed_amount", fixed_amount: { amount: row.deliveryAmount, currency: "gbp" }, display_name: row.deliveryAmount ? "UK Standard Delivery" : "Free UK Delivery" } }] } : {}),
    success_url: `${site}/account/orders/${row.orderId}?preorder=${stage}-submitted`, cancel_url: `${site}/account/orders/${row.orderId}`,
  };
}
// DB reservation commits before a Stripe call. Retries use the same persisted ID and stable parameters.
// Never release inventory on an ambiguous network error: Stripe may have created a payable session.
export async function depositCheckout(row: PreorderRow, stripe = preorderStripe()) {
  if (row.depositPaidAt) return { orderId: row.orderId, completed: true };
  if (row.status !== "pending_deposit" || row.order.status === "cancelled") throw new PreorderError("This checkout has ended. Start a new pre-order from the product page.", 409, "PREORDER_RESTART");
  if (!row.depositSessionId && Date.now() - row.createdAt.getTime() > 20 * 60 * 60 * 1000) throw new PreorderError("This payment needs a status check. Contact RAF with your order reference.", 409);
  let session: Stripe.Checkout.Session;
  try { session = row.depositSessionId ? await stripe.checkout.sessions.retrieve(row.depositSessionId) : await stripe.checkout.sessions.create(sessionParams(row, "deposit"), { idempotencyKey: `raf-preorder-deposit-${row.orderId}` }); }
  catch(error) {
    if (!row.depositSessionId && error instanceof Stripe.errors.StripeInvalidRequestError && error.statusCode === 400) {
      await prisma.$transaction(async tx => {
        await productPreorderLock(tx, row.productId);
        const claim = await tx.clothingPreorder.updateMany({ where: { orderId: row.orderId, status: "pending_deposit", depositSessionId: null, depositPaidAt: null }, data: { status: "cancelled" } });
        if (claim.count) {
          const restored = await tx.productVariant.updateMany({ where: { id: row.variantId, productId: row.productId }, data: { stock: { increment: row.quantity } } });
          if (restored.count !== 1) throw new Error("Reserved option missing; reconcile stock before retrying.");
          await tx.order.updateMany({ where: { id: row.orderId, status: "pending" }, data: { status: "cancelled" } });
        }
      });
    }
    throw error;
  }
  await prisma.clothingPreorder.updateMany({ where: { orderId: row.orderId, depositSessionId: null }, data: { depositSessionId: session.id } });
  if (session.payment_status === "paid") { await handlePreorderSession(session, "checkout.session.completed"); return { orderId: row.orderId, completed: true }; }
  if (session.status === "expired") { await handlePreorderSession(session, "checkout.session.expired"); throw new PreorderError("The payment session expired. Start a new pre-order from the product page.", 409, "PREORDER_RESTART"); }
  if (!session.url || session.status !== "open") throw new PreorderError("Payment is being confirmed. Refresh your order in a moment.", 409);
  return { orderId: row.orderId, url: session.url };
}
export async function balanceCheckout(orderId: string, stripe = preorderStripe()) {
  let row = await prisma.clothingPreorder.findUnique({ where: { orderId }, include });
  if (!row || !row.depositPaidAt || row.order.status === "cancelled") throw new PreorderError("A confirmed deposit is required before balance payment.", 409);
  if (row.balancePaidAt) return { orderId, completed: true };
  if (!row.readyAt) throw new PreorderError("RAF has not opened the balance payment for this order yet.", 409);
  if (row.balanceSessionId) {
    const existing = await stripe.checkout.sessions.retrieve(row.balanceSessionId);
    if (existing.payment_status === "paid") { await handlePreorderSession(existing, "checkout.session.completed"); return { orderId, completed: true }; }
    if (existing.status === "open" && existing.url) return { orderId, url: existing.url };
    if (existing.status !== "expired") throw new PreorderError("Your balance payment is being confirmed. Check back shortly.", 409);
    // Expiry replaces only the balance session. The original deposit and reservation remain intact.
    await prisma.clothingPreorder.updateMany({ where: { orderId, balanceSessionId: existing.id, balanceVersion: row.balanceVersion, balancePaidAt: null }, data: { balanceSessionId: null, balanceVersion: { increment: 1 } } });
    row = await prisma.clothingPreorder.findUniqueOrThrow({ where: { orderId }, include });
    if (row.balanceSessionId) return balanceCheckout(orderId, stripe);
  }
  const session = await stripe.checkout.sessions.create(sessionParams(row, "balance"), { idempotencyKey: `raf-preorder-balance-${orderId}-${row.balanceVersion}` });
  await prisma.clothingPreorder.updateMany({ where: { orderId, balanceVersion: row.balanceVersion, balanceSessionId: null, balancePaidAt: null }, data: { balanceSessionId: session.id, status: "balance_due" } });
  if (!session.url) throw new PreorderError("The payment link is temporarily unavailable.", 503);
  return { orderId, url: session.url };
}

export async function handlePreorderSession(session: Stripe.Checkout.Session, eventType: string) {
  const orderId = session.metadata?.preorderOrderId, stage = session.metadata?.preorderStage;
  if (!orderId || !["deposit", "balance"].includes(stage || "")) throw new PreorderError("Invalid pre-order payment reference.");
  if (!["checkout.session.completed", "checkout.session.async_payment_succeeded", "checkout.session.expired"].includes(eventType)) return;
  await prisma.$transaction(async tx => {
    const initial = await tx.clothingPreorder.findUnique({ where: { orderId } });
    if (!initial) throw new PreorderError("Pre-order payment record not found.");
    await productPreorderLock(tx, initial.productId);
    const row = await tx.clothingPreorder.findUniqueOrThrow({ where: { orderId }, include });
    const field = stage === "deposit" ? "depositSessionId" : "balanceSessionId";
    const expected = stage === "deposit" ? row.depositAmount : row.order.amount - row.depositAmount;
    if (session.client_reference_id !== orderId || session.currency !== "gbp" || session.amount_total !== expected || (row[field] && row[field] !== session.id)) throw new PreorderError("Pre-order payment does not match its stored amount and session.");
    if (eventType === "checkout.session.expired") {
      if (stage !== "deposit" || session.status !== "expired" || session.payment_status === "paid") return;
      const claim = await tx.clothingPreorder.updateMany({ where: { orderId, status: "pending_deposit", depositPaidAt: null, OR: [{ depositSessionId: null }, { depositSessionId: session.id }] }, data: { status: "expired", depositSessionId: session.id } });
      if (claim.count) {
        const restored = await tx.productVariant.updateMany({ where: { id: row.variantId, productId: row.productId }, data: { stock: { increment: row.quantity } } });
        if (restored.count !== 1) throw new Error("Reserved option missing; reconcile stock before retrying.");
        await tx.order.updateMany({ where: { id: orderId, status: "pending" }, data: { status: "cancelled" } });
      }
      return;
    }
    if (session.payment_status !== "paid") return;
    if (stage === "deposit") {
      if (row.depositPaidAt) return;
      if (row.status !== "pending_deposit" || row.order.status !== "pending") throw new Error("Paid deposit needs manual reconciliation.");
      await tx.clothingPreorder.updateMany({ where: { orderId, depositPaidAt: null, status: "pending_deposit" }, data: { depositSessionId: session.id, depositPaidAt: new Date(), status: "deposit_paid" } });
      // Deliberately leave Order.pending: a deposit is not full payment.
    } else {
      if (row.balancePaidAt) return;
      if (!row.depositPaidAt || !row.readyAt || row.order.status !== "pending") throw new Error("Balance payment prerequisites do not match.");
      const shipping = session.collected_information?.shipping_details;
      if (!shipping?.address || shipping.address.country !== "GB") throw new Error("Paid balance is missing its UK delivery address.");
      await tx.clothingPreorder.updateMany({ where: { orderId, balancePaidAt: null, depositPaidAt: { not: null } }, data: { balanceSessionId: session.id, balancePaidAt: new Date(), status: "paid" } });
      await tx.order.update({ where: { id: orderId }, data: { status: "paid", shippingAddress: JSON.parse(JSON.stringify(shipping)) } });
      // Stock was reserved once before deposit checkout; balance payment never decrements it again.
    }
  }, { maxWait: 10000, timeout: 15000 });
}
export function preorderFailure(error: unknown) {
  if (error instanceof NewsInputError) return Response.json({ error: error.message }, { status: error.status, headers: { "Cache-Control": "private, no-store" } });
  if (error instanceof PreorderError) return Response.json({ error: error.message, code: error.code }, { status: error.status, headers: { "Cache-Control": "private, no-store" } });
  console.error("Pre-order operation failed:", error instanceof Error ? error.name : "UnknownError");
  return Response.json({ error: "The payment could not be completed. Check your order before trying again; contact RAF if its status remains unclear." }, { status: 503, headers: { "Cache-Control": "private, no-store" } });
}
