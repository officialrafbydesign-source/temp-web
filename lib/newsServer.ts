import "server-only";
import { prisma } from "@/lib/prisma";
export const publicNewsWhere = () => ({ isPublished: true, deletedAt: null, publishedAt: { lte: new Date() } });
export const newsCardSelect = { id: true, slug: true, title: true, excerpt: true, category: true, coverUrl: true, publishedAt: true } as const;
export async function listPublicNews(page = 1, size = 12) {
  page = Math.max(1, Math.min(1000, Math.floor(page) || 1)); size = Math.max(1, Math.min(24, Math.floor(size) || 12));
  const where = publicNewsWhere();
  const [posts, total] = await Promise.all([prisma.newsPost.findMany({ where, select: newsCardSelect, orderBy: [{ publishedAt: "desc" }, { id: "desc" }], skip: (page - 1) * size, take: size }), prisma.newsPost.count({ where })]);
  return { posts, total, page, pages: Math.ceil(total / size) };
}
export function getPublicNews(slug: string) { return prisma.newsPost.findFirst({ where: { ...publicNewsWhere(), slug } }); }
