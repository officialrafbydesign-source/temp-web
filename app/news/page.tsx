import type { Metadata } from "next";
import Link from "next/link";
import PageHeader from "@/components/layout/PageHeader";
import NewsCards from "@/components/news/NewsCards";
import { listPublicNews } from "@/lib/newsServer";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "News & updates | RAF By Design", description: "The latest music, design, HipHop100 and studio updates from RAF By Design." };
export default async function NewsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const { page: input } = await searchParams, page = Math.max(1, Math.min(1000, Math.floor(Number(input)) || 1));
  const result = await listPublicNews(page);
  return <div className="min-h-screen bg-zinc-950 pb-24 pt-24"><PageHeader title="News & updates" eyebrow="Latest from RAF" description="Releases, design work, HipHop100 and the work behind the scenes." /><div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">{result.posts.length ? <NewsCards posts={result.posts} /> : <p className="rounded-xl border border-white/15 p-6 text-base leading-7 text-zinc-300">{result.total ? "No updates on this page." : "Our first updates will appear here. Explore our work while we prepare them."} <Link href="/" className="font-bold text-red-200 underline">Visit RAF By Design</Link>.</p>}{result.pages > 1 && <nav aria-label="News pages" className="mt-8 flex items-center gap-4">{page > 1 && <Link href={`/news?page=${page - 1}`} className="rounded-lg border border-white/20 px-4 py-3">Previous</Link>}<span className="text-sm text-zinc-400">Page {page} of {result.pages}</span>{page < result.pages && <Link href={`/news?page=${page + 1}`} className="rounded-lg border border-white/20 px-4 py-3">Next</Link>}</nav>}</div></div>;
}
