import Link from "next/link";

export const clothingPreviews = [
  { slug: "adults", title: "Adult pre-orders", description: "Upcoming adult clothing", pageTitle: "Adult clothing pre-orders", detail: "New adult HipHop100 items are being prepared. Product photographs, prices, sizes and expected dispatch information will appear here when the items are ready for pre-orders." },
  { slug: "kids", title: "Kids range", description: "Upcoming kids clothing", pageTitle: "HipHop100 Kids", detail: "A new HipHop100 kids range is being prepared. Product photographs, available sizes, prices and pre-order information will appear here as the items are confirmed." },
] as const;

export const hiphopPreviewImage = "https://res.cloudinary.com/dcrkpsnn9/image/upload/v1791740242/HIPHOP100_BANNER_LOGO_ONLY_qgqmlr.png";

export default function ClothingPromotions() {
  return <nav aria-label="Upcoming clothing and pre-orders" className="grid h-full min-h-0 min-w-0 grid-cols-2 gap-4 lg:[contain:size]">
    {clothingPreviews.map(item => <Link href={`/clothing/pre-orders?collection=${item.slug}`} key={item.slug} className="group flex min-h-0 min-w-0 flex-col items-start justify-center gap-2 rounded-xl border border-amber-300/35 bg-black/80 p-4 transition hover:border-amber-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300 sm:items-start sm:gap-3">
      <img src={hiphopPreviewImage} alt="" className="h-24 min-h-0 w-full flex-1 object-contain lg:h-auto" />
      <span className="min-w-0"><span className="block text-base font-bold leading-6 text-amber-200">{item.title}</span><span className="mt-1 block text-xs leading-5 text-zinc-300">View the collection <span aria-hidden="true">→</span></span></span>
    </Link>)}
  </nav>;
}
