"use client";
import { useRef, useState } from "react";
import { clothingPrice } from "@/lib/clothingPresentation";
export default function PreorderDepositButton({ productId, variantId, quantity, depositUnit, enabled }: { productId: string; variantId?: string; quantity: number; depositUnit: number | null; enabled: boolean }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState(""); const running = useRef(false), requestId = useRef({ key: "", id: "" });
  async function checkout() {
    if (!enabled || !variantId || depositUnit === null || running.current) return;
    running.current = true; setBusy(true); setError("");
    const key = `raf-preorder-checkout-v1:${productId}:${variantId}:${quantity}`;
    try {
      if (requestId.current.key !== key) { let saved = ""; try { saved = sessionStorage.getItem(key) || ""; } catch {} requestId.current = { key, id: saved || crypto.randomUUID() }; try { sessionStorage.setItem(key, requestId.current.id); } catch {} }
      const response = await fetch("/api/clothing/preorders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId, variantId, quantity, requestId: requestId.current.id }) });
      const result = await response.json().catch(() => null);
      if (response.status === 401) { location.assign(`/login?returnTo=${encodeURIComponent(`/clothing/${productId}`)}`); return; }
      if (!response.ok) { if (result?.code === "PREORDER_RESTART") { try { sessionStorage.removeItem(key); } catch {} requestId.current = { key: "", id: "" }; } throw Error(result?.error || "Could not open payment. Check your account orders before trying again."); }
      if (result?.completed && result.orderId) { try { sessionStorage.removeItem(key); } catch {} requestId.current = { key: "", id: "" }; location.assign(`/account/orders/${encodeURIComponent(result.orderId)}`); return; }
      if (!result?.url || !/^https:\/\//.test(result.url)) throw Error("Payment address unavailable. Check your account order before retrying.");
      location.assign(result.url);
    } catch(error) { setError(error instanceof Error ? error.message : "Payment is temporarily unavailable."); }
    finally { running.current = false; setBusy(false); }
  }
  return <div className="mt-5"><button type="button" disabled={!enabled || busy} onClick={() => void checkout()} className="min-h-14 w-full rounded-xl bg-amber-300 px-6 py-4 font-bold text-black hover:bg-amber-200 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-400">{busy ? "Opening secure payment…" : enabled && depositUnit !== null ? `Pre-order deposit · ${clothingPrice(depositUnit * quantity / 100)}` : "Pre-order deposit · Not open yet"}</button>{error && <p role="alert" className="mt-3 text-sm leading-6 text-red-200">{error}</p>}</div>;
}
