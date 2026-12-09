import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicNews } from "@/lib/newsServer";
import { newsDate } from "@/lib/news";
import NewsBody from "@/components/news/NewsBody";
export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> { const post = await getPublicNews((await params).slug); if (!post) return { title: "Update unavailable | RAF By Design", robots: { index: false } }; return { title: `${post.title} | RAF By Design`, description: post.excerpt, alternates: { canonical: `https://www.rafbydesign.co.uk/news/${post.slug}` }, openGraph: { title: post.title, description: post.excerpt, type: "article", publishedTime: post.publishedAt?.toISOString(), ...(post.coverUrl ? { images: [post.coverUrl] } : {}) } }; }
export default async function NewsArticle({ params }: Props) {
  const post = await getPublicNews((await params).slug); if (!post) notFound();
  return <div className="min-h-screen bg-zinc-950 pb-24 pt-32"><article className="mx-auto max-w-4xl px-4 sm:px-6"><Link href="/news" className="inline-block py-3 text-base font-semibold text-red-200 hover:underline">All news & updates</Link><header className="border-b border-white/15 py-6"><p className="text-sm font-bold text-red-200">{post.category} <span className="font-normal text-zinc-400">· {newsDate(post.publishedAt)}</span></p><h1 className="mt-4 break-words text-3xl font-black leading-tight text-white sm:text-5xl">{post.title}</h1><p className="mt-5 text-lg leading-8 text-zinc-300">{post.excerpt}</p></header>{post.coverUrl && <img src={post.coverUrl} alt={post.title} className="my-8 max-h-[36rem] w-full rounded-2xl border border-white/10 object-contain" />}<div className="py-8"><NewsBody body={post.body} /></div>{post.relatedUrl && <a href={post.relatedUrl} {...(post.relatedUrl.startsWith("https:") ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="inline-flex min-h-12 items-center rounded-lg bg-red-600 px-6 py-3 text-base font-bold text-white hover:bg-red-500">{post.relatedLabel}</a>}<footer className="mt-10 border-t border-white/15 pt-6 text-sm text-zinc-400">RAF By Design · Music, design and HipHop100</footer></article></div>;
}
