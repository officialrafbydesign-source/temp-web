export const NEWS_CATEGORIES = ["Music", "Design", "HipHop100", "Studio", "Site updates"] as const;
export type NewsCategory = typeof NEWS_CATEGORIES[number];
export type NewsCard = { id: string; slug: string; title: string; excerpt: string; category: string; coverUrl: string | null; publishedAt: string | Date | null };
export class NewsInputError extends Error { constructor(message: string, public status = 400) { super(message); } }
export function newsSlug(value: string) { return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 140).replace(/-$/, ""); }
export function newsPublicUrl(value: unknown, relative = false): string | null {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string" || value.length > 2048) throw new NewsInputError("Use a valid public URL.");
  const raw = value.trim();
  if (!raw) return null;
  if (relative && /^\/(?!\/)/.test(raw) && !/[\\\x00-\x20]/.test(raw)) return raw;
  try { const url = new URL(raw); if (url.protocol !== "https:" || url.username || url.password || /x-amz-|signature|(?:access_)?token=/i.test(url.search)) throw Error(); return url.href; }
  catch { throw new NewsInputError("Use a public HTTPS URL, without private download tokens."); }
}
function text(value: unknown, name: string, max: number) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > max) throw new NewsInputError(`${name} is required (maximum ${max} characters).`);
  return value.trim();
}
export function parseNewsInput(input: Record<string, unknown>) {
  const title = text(input.title, "Title", 160), excerpt = text(input.excerpt, "Summary", 400), body = text(input.body, "Article", 40000);
  const slug = text(input.slug, "Page address", 140);
  if (slug !== newsSlug(slug)) throw new NewsInputError("Use lowercase letters, numbers and hyphens in the page address.");
  if (!NEWS_CATEGORIES.includes(input.category as NewsCategory)) throw new NewsInputError("Choose a news category.");
  if (typeof input.isPublished !== "boolean") throw new NewsInputError("Choose draft or published status.");
  const relatedUrl = newsPublicUrl(input.relatedUrl, true);
  const relatedLabel = relatedUrl ? text(input.relatedLabel, "Link label", 100) : null;
  return { title, excerpt, body, slug, category: input.category as NewsCategory, coverUrl: newsPublicUrl(input.coverUrl), relatedUrl, relatedLabel, isPublished: input.isPublished };
}
export function newsDate(value: string | Date | null) { const date = value ? new Date(value) : null; return date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/London" }) : ""; }
