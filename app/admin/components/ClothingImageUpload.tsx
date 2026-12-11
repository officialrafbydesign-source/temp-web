"use client";
import { useEffect, useRef, useState } from "react";
import { clothingImageFolder, clothingImageFormats, clothingImageInstructions, clothingImageMaxBytes, clothingImageMaxFiles, confirmClothingImageUpload, parseClothingImageUpload } from "@/lib/clothingImageUpload";

export default function ClothingImageUpload({ disabled, onUploaded, onBusyChange }: { disabled?: boolean; onUploaded: (url: string) => void; onBusyChange: (busy: boolean) => void }) {
  const [files, setFiles] = useState<File[]>([]), [busy, setBusy] = useState(false), [message, setMessage] = useState(""), [results, setResults] = useState<{ name: string; message: string }[]>([]);
  const input = useRef<HTMLInputElement>(null), running = useRef(false), mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    if (!busy) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy]);
  async function upload() {
    if (running.current || disabled || !files.length) return;
    try {
      if (files.length > clothingImageMaxFiles) throw Error(`Choose up to ${clothingImageMaxFiles} images at a time.`);
      for (const file of files) parseClothingImageUpload({ fileName: file.name, bytes: file.size });
    } catch (error) { setMessage(error instanceof Error ? error.message : "Choose clothing images."); return; }
    running.current = true; setBusy(true); onBusyChange(true); setResults([]);
    let succeeded = 0, failed = 0;
    try {
      for (let index = 0; index < files.length; index++) {
        if (!mounted.current) break;
        const file = files[index];
        setMessage(`Uploading ${index + 1} of ${files.length}: ${file.name}`);
        try {
          const signed = await fetch("/api/admin/clothing/upload", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fileName: file.name, bytes: file.size }) });
          if (!mounted.current) break;
          const data = await signed.json().catch(() => null);
          if (!mounted.current) break;
          if (!signed.ok) throw Error(data?.error || "The upload could not be started.");
          const auth = clothingImageInstructions(data), form = new FormData();
          form.append("file", file); form.append("api_key", auth.apiKey); form.append("signature", auth.signature);
          for (const [key, value] of Object.entries(auth.params)) form.append(key, value);
          let response: Response;
          try { response = await fetch(auth.uploadUrl, { method: "POST", body: form }); }
          catch { throw Error(`The upload response was lost. Check ${clothingImageFolder} in Cloudinary before trying this file again.`); }
          if (!mounted.current) break;
          const result = await response.json().catch(() => null);
          if (!response.ok) throw Error(result?.error?.message || "Cloudinary could not upload this image.");
          const url = confirmClothingImageUpload(auth, result);
          if (!mounted.current) break;
          onUploaded(url); succeeded++;
          setResults(current => [...current, { name: file.name, message: "Uploaded and added to this product form." }]);
        } catch (error) {
          if (!mounted.current) break;
          failed++;
          setResults(current => [...current, { name: file.name, message: error instanceof Error ? error.message : "Upload failed." }]);
        }
      }
      if (mounted.current) {
        setMessage(`${succeeded} image${succeeded === 1 ? "" : "s"} uploaded${failed ? `; ${failed} failed. Successful images are kept. Select failed files again only after checking their status in Cloudinary.` : ". Save or update the clothing item to attach these images."}`);
        setFiles([]); if (input.current) input.current.value = "";
      }
    } finally { running.current = false; if (mounted.current) { setBusy(false); onBusyChange(false); } }
  }
  return <section aria-labelledby="clothing-upload-heading" className="md:col-span-2 space-y-3 rounded-lg border border-zinc-200 bg-zinc-50 p-4">
    <h2 id="clothing-upload-heading" className="text-lg font-bold">Upload clothing photos</h2>
    <p className="break-words text-sm leading-6 text-zinc-600">Destination: <strong>{clothingImageFolder}</strong>. Upload from your computer to add links and previews below. Existing images stay in place; save the product when ready.</p>
    <label className="block text-sm font-semibold">Choose clothing images<input ref={input} type="file" multiple accept={clothingImageFormats.map(format => `.${format}`).join(",")} disabled={busy || disabled} onChange={event => { setFiles(Array.from(event.target.files || [])); setMessage(""); setResults([]); }} className="mt-2 block w-full min-w-0 rounded border bg-white p-3 text-sm" /></label>
    <p className="text-sm text-zinc-600">JPG, PNG, WebP, GIF or AVIF. Up to {clothingImageMaxFiles} images at a time, {clothingImageMaxBytes / 1_000_000} MB each.</p>
    <button type="button" disabled={busy || disabled || !files.length} onClick={() => void upload()} className="min-h-11 rounded bg-blue-700 px-4 py-3 text-sm font-bold text-white disabled:opacity-40">{busy ? "Uploading clothing images…" : "Upload selected photos"}</button>
    {message && <p role="status" className="break-words text-sm leading-6">{message}</p>}
    {results.length > 0 && <ul className="space-y-2 text-sm">{results.map((result, index) => <li key={index} className="break-words"><strong>{result.name}:</strong> {result.message}</li>)}</ul>}
  </section>;
}
