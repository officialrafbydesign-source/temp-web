"use client";
import { useEffect, useRef, useState } from "react";
import { galleryUploadCategories, galleryUploadFolder, galleryUploadMaxBytes, parseGalleryUpload, type GalleryUploadCategory } from "@/lib/galleryUpload";
export type UploadedGalleryImage = { publicId: string; url: string; category: string; title: string };
export default function GalleryUpload({ disabled, onUploaded }: { disabled?: boolean; onUploaded: (image: UploadedGalleryImage) => void }) {
  const [file, setFile] = useState<File | null>(null), [title, setTitle] = useState(""), [category, setCategory] = useState<GalleryUploadCategory>("Logo Design"), [busy, setBusy] = useState(false), [message, setMessage] = useState(""), [uploaded, setUploaded] = useState<UploadedGalleryImage | null>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (!busy) return; const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; }; window.addEventListener("beforeunload", warn); return () => window.removeEventListener("beforeunload", warn); }, [busy]);
  async function upload() {
    if (!file || busy) return;
    let request;
    try { request = parseGalleryUpload({ fileName: file.name, bytes: file.size, category, title }); } catch (error) { setMessage(error instanceof Error ? error.message : "Choose a valid image."); return; }
    setBusy(true); setUploaded(null); setMessage("Preparing image upload…");
    try {
      const signed = await fetch("/api/admin/design-gallery/upload", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(request) });
      const auth = await signed.json();
      if (!signed.ok) throw Error(auth.error || "The upload could not be started.");
      if (typeof auth.uploadUrl !== "string" || !/^https:\/\/api\.cloudinary\.com\/v1_1\/[^/]+\/image\/upload$/.test(auth.uploadUrl) || auth.folder !== galleryUploadFolder || typeof auth.publicId !== "string") throw Error("The upload instructions were invalid.");
      const form = new FormData(); form.append("file", file); form.append("api_key", auth.apiKey); form.append("signature", auth.signature);
      for (const [key, value] of Object.entries(auth.params || {})) form.append(key, String(value));
      setMessage("Uploading image to Gallery Pics…");
      let response: Response;
      try { response = await fetch(auth.uploadUrl, { method: "POST", body: form }); } catch { throw Error("The upload response was lost. Check Gallery Pics in Cloudinary before trying again."); }
      const result = await response.json();
      if (!response.ok) throw Error(result.error?.message || "Cloudinary could not upload this image.");
      if (result.resource_type !== "image" || result.type !== "upload" || result.public_id !== auth.publicId || typeof result.secure_url !== "string" || !result.secure_url.startsWith("https://res.cloudinary.com/")) throw Error("The upload result could not be confirmed. Check Gallery Pics in Cloudinary before trying again.");
      const image = { publicId: result.public_id, url: result.secure_url, title: request.title, category: request.category };
      setUploaded(image); onUploaded(image); setFile(null); setTitle(""); if (input.current) input.current.value = "";
      setMessage("Uploaded. The image is now in the editor below; add its description and project label, then save the caption. Public gallery discovery may take a moment.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Upload failed. Please try again."); }
    finally { setBusy(false); }
  }
  return <section aria-labelledby="gallery-upload-heading" className="space-y-4 rounded-xl border border-zinc-200 bg-white p-5"><div><h2 id="gallery-upload-heading" className="text-xl font-bold">Upload gallery image</h2><p className="mt-2 text-sm leading-7 text-zinc-600">Destination: <strong>{galleryUploadFolder}</strong>. Uploaded images appear in the public gallery. Choose their category here, then edit the caption below.</p></div>
    <div className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-bold">Gallery category<select aria-label="Gallery category" value={category} disabled={busy || disabled} onChange={event => setCategory(event.target.value as GalleryUploadCategory)} className="mt-2 min-h-11 w-full rounded border border-zinc-300 bg-white p-3">{galleryUploadCategories.map(value => <option key={value}>{value}</option>)}</select></label><label className="text-sm font-bold">Image title<input value={title} maxLength={200} disabled={busy || disabled} onChange={event => setTitle(event.target.value)} className="mt-2 min-h-11 w-full rounded border border-zinc-300 p-3" /></label></div>
    <label className="block text-sm font-bold">Image file<input ref={input} type="file" accept=".jpg,.jpeg,.png,.webp,.gif,.svg,.avif" disabled={busy || disabled} onChange={event => { const next = event.target.files?.[0] || null; setFile(next); setUploaded(null); setMessage(""); setTitle(next?.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").slice(0, 200) || ""); }} className="mt-2 block w-full rounded border border-zinc-300 p-3 text-sm" /></label><p className="text-sm text-zinc-600">JPG, PNG, WebP, GIF, SVG or AVIF. Up to {galleryUploadMaxBytes / 1_000_000} MB per image.</p><button type="button" disabled={!file || busy || disabled} onClick={upload} className="min-h-11 rounded bg-blue-700 px-5 py-3 text-sm font-bold text-white disabled:opacity-40">{busy ? "Uploading…" : "Upload to Gallery Pics"}</button>{message && <p role="status" className="text-sm leading-7">{message}</p>}{uploaded && <div className="flex flex-wrap items-center gap-4 rounded-lg border border-zinc-200 p-3"><img src={uploaded.url} alt={uploaded.title} className="h-20 w-28 object-contain" /><a href={uploaded.url} target="_blank" rel="noopener noreferrer" className="break-all text-sm text-blue-700 underline">Open uploaded image</a></div>}
  </section>;
}
