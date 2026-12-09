import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { readNewsRequest } from "@/lib/newsRequests";
import { balanceCheckout, depositCheckout, preorderFailure } from "@/lib/clothingPreorderServer";
import { PreorderError } from "@/lib/clothingPreorderPricing";
export const runtime = "nodejs";
export async function POST(req: Request, { params }: { params: Promise<{ orderId: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user || !user.emailVerifiedAt) throw new PreorderError("Sign in to a verified account to manage this pre-order.", 401);
    const input = await readNewsRequest(req), { orderId: id } = await params;
    const row = await prisma.clothingPreorder.findFirst({ where: { orderId: id, order: { userId: user.id } }, include: { order: { include: { items: true } } } });
    if (!row) throw new PreorderError("Pre-order not found.", 404);
    if (input.action !== "deposit" && input.action !== "balance") throw new PreorderError("Choose a payment stage.");
    const result = input.action === "deposit" ? await depositCheckout(row) : await balanceCheckout(id);
    return Response.json(result, { headers: { "Cache-Control": "private, no-store" } });
  } catch(error) { return preorderFailure(error); }
}
