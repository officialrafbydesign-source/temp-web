import { listPublicNews } from "@/lib/newsServer";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const url = new URL(req.url);
  try { return Response.json(await listPublicNews(Number(url.searchParams.get("page")) || 1, Number(url.searchParams.get("limit")) || 12), { headers: { "Cache-Control": "no-store" } }); }
  catch { return Response.json({ error: "Updates are temporarily unavailable." }, { status: 503, headers: { "Cache-Control": "no-store" } }); }
}
