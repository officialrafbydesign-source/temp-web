import { authorizeAdminApi } from "@/lib/adminApi";
import { prisma } from "@/lib/prisma";
import { readNewsRequest } from "@/lib/newsRequests";
import { balanceCheckout, depositCheckout, handlePreorderSession, preorderFailure, preorderStripe } from "@/lib/clothingPreorderServer";
import { PreorderError } from "@/lib/clothingPreorderPricing";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  try { const auth = await authorizeAdminApi(); if (!auth.authorized) return auth.response;
    const rows = await prisma.clothingPreorder.findMany({ orderBy: { createdAt: "desc" }, take: 200, include: { order: { select: { id: true, amount: true, status: true, email: true, items: { select: { title: true, quantity: true } } } } } });
    return Response.json({ preorders: rows }, { headers: { "Cache-Control": "private, no-store" } });
  } catch(error) { return preorderFailure(error); }
}
export async function POST(req: Request) {
  try {
    const auth = await authorizeAdminApi(); if (!auth.authorized) return auth.response;
    const input = await readNewsRequest(req);
    if (typeof input.orderId !== "string" || input.orderId.length > 200 || !["balance", "check", "expire"].includes(String(input.action))) throw new PreorderError("Choose a pre-order and valid action.");
    const row = await prisma.clothingPreorder.findUnique({ where: { orderId: input.orderId }, include: { order: { include: { items: true } } } });
    if (!row) throw new PreorderError("Pre-order not found.", 404);
    const stripe = preorderStripe(); let result: Record<string, unknown> = {};
    if (input.action === "balance") {
      if (!row.depositPaidAt || row.balancePaidAt || row.order.status === "cancelled") throw new PreorderError("This order is not waiting for a balance payment.", 409);
      await prisma.clothingPreorder.updateMany({ where: { orderId: row.orderId, depositPaidAt: { not: null }, balancePaidAt: null, readyAt: null }, data: { readyAt: new Date() } });
      result = await balanceCheckout(row.orderId, stripe);
    } else if (input.action === "expire") {
      if (row.status !== "pending_deposit" || row.depositPaidAt) throw new PreorderError("Only an unpaid deposit checkout can be expired. Paid pre-orders require payment reconciliation.", 409);
      // Recover a lost creation response using the original idempotency key before expiring it.
      if (!row.depositSessionId) await depositCheckout(row, stripe);
      const refreshed = await prisma.clothingPreorder.findUniqueOrThrow({ where: { orderId: row.orderId } });
      if (!refreshed.depositSessionId) throw new PreorderError("The payment session needs manual reconciliation.", 409);
      let session = await stripe.checkout.sessions.retrieve(refreshed.depositSessionId);
      if (session.status === "open") session = await stripe.checkout.sessions.expire(session.id);
      await handlePreorderSession(session, session.payment_status === "paid" ? "checkout.session.completed" : "checkout.session.expired");
      result = { message: session.payment_status === "paid" ? "The deposit was already paid; its payment has been recorded." : "Unpaid checkout expired and its reserved stock released." };
    } else {
      for (const id of [row.depositSessionId, row.balanceSessionId].filter((id): id is string => Boolean(id))) {
        const session = await stripe.checkout.sessions.retrieve(id);
        if (session.payment_status === "paid" || session.status === "expired") await handlePreorderSession(session, session.payment_status === "paid" ? "checkout.session.completed" : "checkout.session.expired");
      }
      if (!row.depositSessionId && row.status === "pending_deposit") result = await depositCheckout(row, stripe);
      result = { ...result, message: "Checked the stored payment sessions against Stripe. Refresh the order to see the latest status." };
    }
    return Response.json(result, { headers: { "Cache-Control": "private, no-store" } });
  } catch(error) { return preorderFailure(error); }
}
