"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import NewsCards from "./NewsCards";
import type { NewsCard } from "@/lib/news";
export default function LatestNews() {
  const [posts, setPosts] = useState<NewsCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/news?limit=3", { cache: "no-store", signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error("News unavailable");
      const data = await response.json();
      if (!Array.isArray(data.posts)) throw new Error("News unavailable");
      if (!controller.signal.aborted) setPosts(data.posts);
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);
  return <section aria-labelledby="latest-news-heading" className="rounded-2xl border border-white/15 bg-black/85 p-4 sm:p-6"><div className="mb-5 flex flex-wrap items-end justify-between gap-4"><div><h2 id="latest-news-heading" className="font-raf text-2xl text-white sm:text-3xl">News &amp; blog</h2><p className="mt-2 text-base text-zinc-300">New releases, creative work and what we’re improving.</p></div><Link href="/news" className="rounded-lg border border-white/20 px-4 py-3 text-sm font-bold hover:border-red-300">All news &amp; posts</Link></div>{posts.length ? <NewsCards posts={posts} headingLevel={3} /> : <p role="status" className="text-sm leading-7 text-zinc-400">{loading ? "Loading updates…" : failed ? "Updates are unavailable right now. Please try again later." : "No posts have been published yet."}</p>}</section>;
}
