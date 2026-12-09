import "server-only";
import { NewsInputError } from "@/lib/news";
export async function readNewsRequest(req: Request): Promise<Record<string, unknown>> {
  const suppliedOrigin = req.headers.get("origin"), url = new URL(req.url);
  // Next's internal URL may use localhost behind a proxy. Host retains the browser-facing host.
  const host = req.headers.get("host") || url.host;
  const protocol = req.headers.get("x-forwarded-proto") || url.protocol.replace(":", "");
  let sameOrigin = !suppliedOrigin;
  try { if (suppliedOrigin) sameOrigin = suppliedOrigin === new URL(`${protocol}://${host}`).origin; } catch { sameOrigin = false; }
  if (req.headers.get("sec-fetch-site") === "cross-site" || !sameOrigin) throw new NewsInputError("Submit changes from this website.", 403);
  if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json")) throw new NewsInputError("Send JSON.", 415);
  const limit = 65536;
  if (Number(req.headers.get("content-length")) > limit) throw new NewsInputError("Article request is too large.", 413);
  const reader = req.body?.getReader(); if (!reader) throw new NewsInputError("Missing article.");
  let length = 0; const chunks: Uint8Array[] = [];
  try { for (;;) { const part = await reader.read(); if (part.done) break; length += part.value.length; if (length > limit) { await reader.cancel(); throw new NewsInputError("Article request is too large.", 413); } chunks.push(part.value); } }
  finally { reader.releaseLock(); }
  try { const raw = Buffer.concat(chunks).toString("utf8"), data = JSON.parse(raw); if (!data || typeof data !== "object" || Array.isArray(data)) throw Error(); return data; }
  catch { throw new NewsInputError("Invalid article request."); }
}
export function newsFailure(error: unknown) {
  const duplicate = error && typeof error === "object" && "code" in error && error.code === "P2002";
  return Response.json({ error: error instanceof NewsInputError ? error.message : duplicate ? "That page address is already in use." : "News could not be saved. Please try again." }, { status: error instanceof NewsInputError ? error.status : duplicate ? 409 : 503, headers: { "Cache-Control": "private, no-store" } });
}
