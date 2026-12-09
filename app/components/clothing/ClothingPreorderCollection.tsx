"use client";

import { clothingDepositPence } from "@/lib/clothingPreorderPricing";
import { useEffect, useState } from "react";
import Link from "next/link";
import { clothingPreorderAudience, PREORDER_AUDIENCES, type ClothingPreorderAudience } from "@/lib/clothingPreorders";
import { clothingAmount, clothingImages, clothingPrice, clothingStock, type ClothingItem } from "@/lib/clothingPresentation";

export default function ClothingPreorderCollection({ audience }: { audience: ClothingPreorderAudience | "all" }) {
  const [products, setProducts] = useState<ClothingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError(false); setProducts([]);
    fetch("/api/clothing", { cache: "no-store", signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error("Catalogue unavailable");
      const data = await response.json();
      if (!Array.isArray(data)) throw new Error("Catalogue unavailable");
      if (!controller.signal.aborted) setProducts(data.filter((item: ClothingItem) => item.isPublished !== false && !item.deletedAt && Boolean(clothingPreorderAudience(item.tags))));
    }).catch(() => { if (!controller.signal.aborted) setError(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);
  const shown = products.filter(item => audience === "all" || clothingPreorderAudience(item.tags) === audience);

  return <section aria-labelledby="preorder-items-heading" className="mt-7">
    <nav aria-label="Pre-order collections" className="mb-6 flex flex-wrap gap-3">{PREORDER_AUDIENCES.map(item => <Link key={item.value} href={item.value === "all" ? "/clothing/pre-orders" : `/clothing/pre-orders?collection=${item.value}`} aria-current={audience === item.value ? "page" : undefined} className={`inline-flex min-h-11 items-center rounded-lg border px-4 py-3 font-bold ${audience === item.value ? "border-amber-300 bg-amber-300 text-black" : "border-white/25 hover:border-amber-300"}`}>{item.label}</Link>)}</nav>
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><h2 id="preorder-items-heading" className="text-2xl font-bold">{PREORDER_AUDIENCES.find(item => item.value === audience)?.label}</h2>{!loading && !error && <p className="text-sm text-zinc-400">{shown.length} {shown.length === 1 ? "item" : "items"}</p>}</div>
    {loading ? <p role="status" className="py-6 text-zinc-400">Loading the collection…</p>
      : error ? <p role="alert" className="rounded-xl border border-red-300/30 p-5 text-zinc-300">The collection could not be loaded. Please refresh to try again.</p>
        : !shown.length ? <div className="rounded-xl border border-white/15 bg-black/50 p-6"><h3 className="text-xl font-bold">New items coming soon</h3><p className="mt-3 text-base leading-7 text-zinc-300">No items have been released for pre-order in this collection yet. Check back for product photographs, sizes, prices and dispatch details.</p><Link href="/clothing" className="mt-5 inline-flex min-h-11 items-center font-bold text-amber-200 underline">Browse current clothing</Link></div>
          : <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">{shown.map(product => {
            const image = clothingImages(product)[0], stock = clothingStock(product);
            return <article key={product.id} className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-white/15 bg-black/60">
              <Link href={`/clothing/${product.id}`} tabIndex={-1} aria-hidden="true" className="flex aspect-[4/5] items-center justify-center bg-zinc-100 p-3">{image ? <img src={image} alt="" loading="lazy" className="h-full w-full object-contain" /> : <span className="px-3 text-center text-sm text-zinc-600">Product photograph coming soon</span>}</Link>
              <div className="flex flex-1 flex-col p-3 sm:p-5"><p className="text-xs font-bold uppercase tracking-wide text-amber-200">Pre-order</p><h3 className="mt-2 break-words text-base font-bold sm:text-lg"><Link href={`/clothing/${product.id}`} className="hover:text-amber-200">{product.name}</Link></h3><p className="mt-3 font-bold">{clothingPrice(clothingAmount(product))}</p>{clothingDepositPence(product) !== null && <p className="mt-2 text-sm text-amber-200">Deposit {clothingPrice((clothingDepositPence(product) || 0)/100)} per item</p>}<p className="mt-2 text-sm leading-6 text-zinc-400">{stock !== null && stock > 0 ? "View sizes and delivery information." : "Preview the item and join the mailing list for updates."}</p><Link href={`/clothing/${product.id}`} className="mt-4 flex min-h-11 items-center justify-center rounded-lg border border-amber-300/50 px-3 py-3 text-center text-sm font-bold text-amber-200 hover:bg-amber-300/10">View item</Link></div>
            </article>;
          })}</div>}
  </section>;
}
