import { notFound, redirect } from "next/navigation";
export default async function LegacyPreorders({ params }: { params: Promise<{ audience: string }> }) {
  const { audience } = await params;
  if (!["adults", "kids", "accessories"].includes(audience)) notFound();
  redirect(`/clothing/pre-orders?collection=${audience}`);
}
