"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import ClothingCatalogue from "@/components/clothing/ClothingCatalogue";
function Catalogue() { const params = useSearchParams(); return <ClothingCatalogue initialRange={params.get("range") || "all"} />; }
export default function ClothingPage() { return <Suspense fallback={<div role="status" className="min-h-screen bg-black px-6 pt-32 text-white">Loading clothing…</div>}><Catalogue /></Suspense>; }
