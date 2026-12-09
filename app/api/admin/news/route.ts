import { prisma } from "@/lib/prisma";
import { authorizeAdminApi } from "@/lib/adminApi";
import { NewsInputError, parseNewsInput } from "@/lib/news";
import { newsFailure, readNewsRequest } from "@/lib/newsRequests";
export const dynamic = "force-dynamic";
const json = (body: unknown) => Response.json(body, { headers: { "Cache-Control": "private, no-store" } });
export async function GET(req: Request) {
  try { const auth = await authorizeAdminApi(); if (!auth.authorized) return auth.response;
    return json({ posts: await prisma.newsPost.findMany({ where: req && new URL(req.url).searchParams.get("includeArchived") === "1" ? {} : { deletedAt: null }, orderBy: { updatedAt: "desc" }, take: 100 }) });
  } catch (error) { return newsFailure(error); }
}
export async function POST(req: Request) {
  try { const auth = await authorizeAdminApi(); if (!auth.authorized) return auth.response;
    const input = await readNewsRequest(req), data = parseNewsInput(input);
    if (input.id !== undefined && (typeof input.id !== "string" || !input.id || input.id.length > 200)) throw new NewsInputError("Invalid article ID.");
    const post = await prisma.$transaction(async tx => {
      if (typeof input.id === "string") {
        const existing = await tx.newsPost.findFirst({ where: { id: input.id, deletedAt: null } });
        if (!existing) throw new NewsInputError("Article no longer exists.", 404);
        if (typeof input.expectedUpdatedAt !== "string" || new Date(input.expectedUpdatedAt).getTime() !== existing.updatedAt.getTime()) throw new NewsInputError("This article changed in another window. Reload before saving.", 409);
        if (existing.publishedAt && existing.slug !== data.slug) throw new NewsInputError("Keep the page address unchanged after publishing so existing links work.");
        const publishedAt = data.isPublished ? existing.publishedAt || new Date() : existing.publishedAt;
        const result = await tx.newsPost.updateMany({ where: { id: existing.id, updatedAt: existing.updatedAt }, data: { ...data, publishedAt } });
        if (result.count !== 1) throw new NewsInputError("This article changed in another window. Reload before saving.", 409);
        return tx.newsPost.findUnique({ where: { id: existing.id } });
      }
      return tx.newsPost.create({ data: { ...data, publishedAt: data.isPublished ? new Date() : null } });
    });
    return json({ post });
  } catch (error) { return newsFailure(error); }
}

export async function PATCH(req: Request) {
  try {
    const auth = await authorizeAdminApi(); if (!auth.authorized) return auth.response;
    const input = await readNewsRequest(req);
    if (typeof input.id !== "string" || !input.id || input.id.length > 200 || !["archive", "restore"].includes(String(input.action))) throw new NewsInputError("Choose a valid article and action.");
    const post = await prisma.$transaction(async tx => {
      const existing = await tx.newsPost.findUnique({ where: { id: input.id as string } });
      if (!existing) throw new NewsInputError("Article no longer exists.", 404);
      if (typeof input.expectedUpdatedAt !== "string" || new Date(input.expectedUpdatedAt).getTime() !== existing.updatedAt.getTime()) throw new NewsInputError("This article changed in another window. Reload before changing its status.", 409);
      const result = await tx.newsPost.updateMany({ where: { id: existing.id, updatedAt: existing.updatedAt }, data: { deletedAt: input.action === "archive" ? new Date() : null, isPublished: false } });
      if (result.count !== 1) throw new NewsInputError("This article changed in another window. Reload before changing its status.", 409);
      return tx.newsPost.findUnique({ where: { id: existing.id } });
    });
    return json({ post });
  } catch (error) { return newsFailure(error); }
}
