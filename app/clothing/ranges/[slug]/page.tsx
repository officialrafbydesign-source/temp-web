import { notFound } from "next/navigation";
import ClothingCatalogue from "@/components/clothing/ClothingCatalogue";
import { CLOTHING_RANGES } from "@/lib/clothingPresentation";
export default async function ClothingRangePage({ params }: { params: Promise<{ slug: string }> }) { const { slug } = await params; if (!CLOTHING_RANGES.some(row => row.slug === slug)) notFound(); return <ClothingCatalogue key={slug} rangeSlug={slug} />; }
