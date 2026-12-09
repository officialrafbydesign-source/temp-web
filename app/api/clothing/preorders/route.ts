import { getCurrentUser } from "@/lib/auth";
import { readNewsRequest } from "@/lib/newsRequests";
import { createPreorder, depositCheckout, preorderFailure, preorderStripe, preorderSiteUrl } from "@/lib/clothingPreorderServer";
import { PreorderError } from "@/lib/clothingPreorderPricing";
import { consumeAuthRateLimit } from "@/lib/authRateLimit";
export const runtime = "nodejs";
export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || !user.emailVerifiedAt) throw new PreorderError("Sign in to a verified account to keep your pre-order and payments together.", 401);
    const input = await readNewsRequest(req);
    const limit = await consumeAuthRateLimit({ action: "clothing-preorder", identifier: user.id, maxAttempts: 20, windowMs: 15*60*1000, blockMs: 15*60*1000 });
    if (!limit.allowed) throw new PreorderError("Too many payment attempts. Wait a few minutes before trying again.", 429);
    const stripe = preorderStripe(); preorderSiteUrl();
    const row = await createPreorder(user, input);
    return Response.json(await depositCheckout(row, stripe), { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return preorderFailure(error); }
}
