import type { Metadata } from "next";
import Link from "next/link";
import PageHeader from "@/components/layout/PageHeader";
import ClothingPreorderCollection from "@/components/clothing/ClothingPreorderCollection";
import { hiphopPreviewImage } from "@/components/clothing/ClothingPromotions";
import { preorderFilter } from "@/lib/clothingPreorders";
export const metadata: Metadata = { title: "HipHop100 pre-orders | RAF By Design", description: "Explore upcoming HipHop100 adult clothing, kids clothing and accessories." };
export default async function ClothingPreorders({ searchParams }: { searchParams: Promise<{ collection?: string }> }) {
  const collection = preorderFilter((await searchParams).collection);
  return <div className="raf-sections min-h-screen bg-zinc-950 pb-24 pt-24 text-white">
    <PageHeader title="HipHop100 pre-orders" eyebrow="Clothing" accent="yellow" description="Upcoming clothing and accessories" />
    <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8"><Link href="/clothing" className="inline-flex min-h-11 items-center text-sm font-bold text-amber-200 underline">Back to clothing</Link>
      <div className="mt-5 flex flex-wrap items-center gap-5 rounded-xl border border-white/15 bg-black/50 p-5"><img src={hiphopPreviewImage} alt="HipHop100" className="h-20 w-44 object-contain" /><p className="max-w-2xl text-base leading-7 text-zinc-300">Browse new adult items, the kids range and accessories in one place. Open a product for photographs, available options and delivery information, or join RAF’s mailing list for updates.</p></div>
      <ClothingPreorderCollection audience={collection} />
    </div>
  </div>;
}
