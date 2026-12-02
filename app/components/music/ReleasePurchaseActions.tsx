"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useCart } from "@/app/context/CartContext";
import MusicFormatPreference from "./MusicFormatPreference";
import ReleaseDownloadOptions from "./ReleaseDownloadOptions";
import { musicPrice, type PreferredMusicFormat } from "@/lib/musicPresentation";

export default function ReleasePurchaseActions({ product }: { product: { id: string; price: number; itemType: string; stock?: number | null; release: { id: string; title: string; type: string; coverUrl?: string | null; songs: { id: string }[] } } }) {
  const { addToCart } = useCart();
  const [format, setFormat] = useState<PreferredMusicFormat>("mp3");
  const [owned, setOwned] = useState(false);
  const [added, setAdded] = useState(false);
  const physical = product.itemType.toUpperCase() === "PHYSICAL";
  const available = !physical || Number(product.stock) > 0;
  useEffect(() => {
    const controller = new AbortController(); setOwned(false); setAdded(false);
    fetch(`/api/music/release/${encodeURIComponent(product.release.id)}/access`, { cache: "no-store", signal: controller.signal }).then(async response => { if (response.ok) setOwned(Boolean((await response.json()).owned)); }).catch(() => {});
    return () => controller.abort();
  }, [product.id, product.release.id]);
  return <div className="space-y-5">
    {!owned && <>{!physical && <MusicFormatPreference value={format} onChange={setFormat} zip />}<button type="button" disabled={!available} onClick={() => { addToCart({ id: product.id, type: "music", title: product.release.title, price: product.price, quantity: 1, image: product.release.coverUrl || undefined, itemType: product.itemType, ...(!physical ? { preferredFormat: format } : {}) }); setAdded(true); }} className="min-h-14 w-full rounded-xl bg-emerald-300 px-6 py-4 text-base font-bold text-black transition hover:bg-emerald-200 disabled:opacity-40">{!available ? "Out of stock" : `${physical ? "Buy physical release" : "Buy full release"} · ${musicPrice(product.price)}`}</button><p className="text-sm text-zinc-400">{physical ? "Physical edition." : `Includes all ${product.release.songs.length} tracks in this release.`}</p></>}
    {added && <p role="status" className="text-sm text-emerald-200">Added to your cart. <Link className="font-bold underline" href="/cart">Continue to checkout</Link>.</p>}
    <ReleaseDownloadOptions releaseId={product.release.id} />
  </div>;
}
