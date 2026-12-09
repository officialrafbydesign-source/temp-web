"use client";
import Link from "next/link";
import { useState } from "react";
const money = (value: number) => new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(value/100);
type Details = { orderId: string; status: string; depositAmount: number; deliveryAmount: number; deliveryInformation: string; depositPaidAt: string | null; balancePaidAt: string | null; readyAt: string | null; total: number };
export default function PreorderPaymentPanel({ details, admin = false }: { details: Details; admin?: boolean }) {
  const [busy, setBusy] = useState(false), [message, setMessage] = useState(""), [error, setError] = useState(""), [url, setUrl] = useState("");
  async function action(value: string) {
    if (busy) return;
    if (value === "balance" && admin && !confirm("Confirm this pre-order is ready for its remaining balance and delivery payment? This opens balance payment in the customer’s account.")) return;
    if (value === "expire" && !confirm("Expire this unpaid deposit checkout and release its reserved stock? A payment already received will be recorded instead.")) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch(admin ? "/api/admin/preorders" : `/api/account/orders/${encodeURIComponent(details.orderId)}/preorder`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId: details.orderId, action: value }) });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw Error(result?.error || "Could not update this payment.");
      if (result.url && /^https:\/\//.test(result.url)) { if (admin) { setUrl(result.url); setMessage("Payment link ready. Share it privately with this customer. Refresh the order to see its latest status."); } else location.assign(result.url); }
      else if (!admin && result.completed) location.reload();
      else setMessage(result.message || "Payment status updated. Refresh this order to see it.");
    } catch(error) { setError(error instanceof Error ? error.message : "Payment is temporarily unavailable."); }
    finally { setBusy(false); }
  }
  const expired = ["expired", "cancelled"].includes(details.status);
  const paymentStatus = details.balancePaidAt ? "Fully paid" : details.depositPaidAt ? details.readyAt ? "Balance ready to pay" : "Deposit paid · Waiting for RAF" : expired ? "Unpaid checkout expired" : "Deposit awaiting payment";
  const button = "min-h-11 rounded-lg border border-zinc-500 bg-white px-4 py-3 font-bold text-zinc-950 disabled:opacity-40";
  return <section aria-labelledby={`preorder-payments-${details.orderId}`} className="my-6 rounded-xl border-2 border-amber-600 bg-amber-50 p-5 text-zinc-950"><h2 id={`preorder-payments-${details.orderId}`} className="text-2xl font-bold">Pre-order payments</h2><p className="mt-2 font-bold">{paymentStatus}</p><dl className="mt-4 grid gap-3 text-base sm:grid-cols-2"><div><dt>Full order including delivery</dt><dd className="font-bold">{money(details.total)}</dd></div><div><dt>Deposit {details.depositPaidAt ? "paid" : "due"}</dt><dd className="font-bold">{money(details.depositAmount)}</dd></div><div><dt>Remaining balance {details.balancePaidAt ? "paid" : "before dispatch"}</dt><dd className="font-bold">{money(details.total-details.depositAmount)}</dd></div><div><dt>Delivery included in that balance</dt><dd className="font-bold">{money(details.deliveryAmount)}</dd></div></dl>
    <p className="mt-4 whitespace-pre-line text-sm leading-6">{details.deliveryInformation}</p><p className="mt-3 text-sm leading-6">A deposit is a part payment. RAF opens the remaining balance when the item is ready; both stages must be paid before dispatch.</p>
    {!expired && <div className="mt-4 flex flex-wrap gap-3">{admin ? <><button type="button" className={button} disabled={busy} onClick={() => void action("check")}>Check Stripe status</button>{details.depositPaidAt && !details.balancePaidAt && <button type="button" className={button} disabled={busy} onClick={() => void action("balance")}>Create balance payment link</button>}{!details.depositPaidAt && <button type="button" className={button} disabled={busy} onClick={() => void action("expire")}>Expire unpaid checkout</button>}</> : <>{!details.depositPaidAt && <button type="button" className={button} disabled={busy} onClick={() => void action("deposit")}>Continue deposit payment</button>}{details.depositPaidAt && details.readyAt && !details.balancePaidAt && <button type="button" className={button} disabled={busy} onClick={() => void action("balance")}>Pay balance and delivery · {money(details.total-details.depositAmount)}</button>}</>}</div>}
    {url && <div className="mt-4"><label className="block text-sm font-bold">Private Stripe payment link<input readOnly value={url} onFocus={e => e.target.select()} className="mt-2 block w-full rounded border border-zinc-400 bg-white p-3 text-sm font-normal" /></label><a href={url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block underline">Open payment link</a></div>}
    {admin && <Link href={`/account/orders/${details.orderId}`} className="sr-only">Customer order address</Link>}{message && <p role="status" className="mt-4 text-sm leading-6">{message}</p>}{error && <p role="alert" className="mt-4 text-sm leading-6 text-red-800">{error}</p>}
  </section>;
}
