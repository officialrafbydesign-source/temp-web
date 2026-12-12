import "server-only";
export class GalleryRequestError extends Error { constructor(message: string, public status = 400) { super(message); } }
export async function readGalleryRequest(req: Request, maximumBytes = 16384): Promise<Record<string, unknown>> {
  const url = new URL(req.url), origin = req.headers.get("origin");
  const host = req.headers.get("host") || url.host, protocol = req.headers.get("x-forwarded-proto") || url.protocol.replace(":", "");
  if (req.headers.get("sec-fetch-site") === "cross-site" || (origin && origin !== new URL(`${protocol}://${host}`).origin)) throw new GalleryRequestError("Submit changes from this website.", 403);
  if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json")) throw new GalleryRequestError("Send JSON.", 415);
  const reader = req.body?.getReader(); if (!reader) throw new GalleryRequestError("Missing gallery update.");
  const chunks: Uint8Array[] = []; let bytes = 0;
  try { for (;;) { const part = await reader.read(); if (part.done) break; bytes += part.value.length; if (bytes > maximumBytes) { await reader.cancel(); throw new GalleryRequestError("Gallery update is too large.", 413); } chunks.push(part.value); } }
  finally { reader.releaseLock(); }
  try { const data = JSON.parse(Buffer.concat(chunks).toString("utf8")); if (!data || typeof data !== "object" || Array.isArray(data)) throw Error(); return data; }
  catch { throw new GalleryRequestError("Invalid gallery update."); }
}
export function galleryFailure(error: unknown) {
  const conflict = error && typeof error === "object" && "code" in error && error.code === "P2002";
  return Response.json({ error: error instanceof GalleryRequestError ? error.message : conflict ? "This caption changed in another window. Reload before saving." : "The gallery could not be saved. Please try again." }, { status: error instanceof GalleryRequestError ? error.status : conflict ? 409 : 503, headers: { "Cache-Control": "private, no-store" } });
}
