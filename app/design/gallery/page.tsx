"use client";
import { useEffect, useRef, useState } from "react";
import PageHeader from "@/components/layout/PageHeader";
import useDesignGallery from "@/components/design/useDesignGallery";
import { captionFor, galleryImageKey, galleryIntroKey, galleryIntroPlaceholder, galleryProjectLabel, type GalleryImage } from "@/lib/designGallery";
function Visual({ image }: { image: GalleryImage }) {
 const [failed,setFailed]=useState(false);
 useEffect(()=>setFailed(false),[image.url]);
 return failed ? <span className="p-5 text-center text-sm text-zinc-400">Image unavailable</span> : <img src={image.url} alt={image.alt} onError={()=>setFailed(true)} loading="lazy" className="h-full w-full object-contain" />;
}
export default function DesignGalleryPage() {
 const {sections,captions,loading}=useDesignGallery();
 const [selected,setSelected]=useState<GalleryImage|null>(null), dialog=useRef<HTMLDialogElement>(null), launcher=useRef<HTMLElement|null>(null);
 useEffect(()=>{const modal=dialog.current;if(selected)modal?.showModal();return()=>{modal?.close();launcher.current?.focus({preventScroll:true});};},[selected]);
 const selectedCaption=selected ? captionFor(selected,captions) : null;
 return <div className="min-h-screen bg-black/60 pb-24 pt-24 text-white">
  <PageHeader title="Design gallery" accent="blue" description="Selected logos, artwork, branding and promotional design." />
  <div className="w-full space-y-8 px-4 py-7 sm:px-6 lg:px-8">
   <section aria-labelledby="gallery-intro-heading" className="rounded-xl border border-white/15 bg-black/70 p-5 sm:p-6"><h2 id="gallery-intro-heading" className="text-xl font-bold">{captions[galleryIntroKey]?.title || "About the gallery"}</h2><p className="mt-3 whitespace-pre-line text-base leading-8 text-zinc-300">{captions[galleryIntroKey]?.description || galleryIntroPlaceholder}</p></section>
   {loading && <p role="status" className="text-sm text-zinc-400">Loading gallery…</p>}
   {sections.map((section,index)=><section key={section.service} aria-labelledby={`gallery-section-${index}`} className="min-w-0 rounded-2xl border border-white/15 bg-black/70 p-4 sm:p-6">
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-4"><h2 id={`gallery-section-${index}`} className="text-2xl font-bold">{section.service}</h2><p className="text-sm text-zinc-400">{section.images.length} {section.images.length===1?"design":"designs"}</p></div>
    <div className="flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4 [scrollbar-color:#3b82f6_transparent] [scrollbar-width:thin]">{section.images.map(image=>{const caption=captionFor(image,captions),label=galleryProjectLabel(caption.projectType);return <article key={galleryImageKey(image)} className="flex w-[min(76vw,340px)] min-w-0 shrink-0 snap-start flex-col overflow-hidden rounded-xl border border-white/15 bg-zinc-950">
     <button type="button" onClick={event=>{launcher.current=event.currentTarget;setSelected(image);}} aria-label={`Enlarge ${caption.title}`} className="flex h-60 w-full shrink-0 items-center justify-center bg-black p-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-300"><Visual image={image}/></button>
     <div className="flex flex-1 flex-col border-t border-white/15 p-4"><h3 className="break-words text-lg font-bold leading-7">{caption.title}</h3>{label && <p className="mt-3 self-start rounded border border-blue-300/40 px-3 py-1.5 text-sm font-semibold text-blue-200">{label}</p>}<div className="mt-3 min-h-24 flex-1 rounded-lg border border-white/15 bg-black/50 p-3"><p className="whitespace-pre-line text-sm leading-7 text-zinc-300">{caption.description || "Description coming soon."}</p></div></div>
    </article>;})}</div>
   </section>)}
  </div>
  {selected && selectedCaption && <dialog ref={dialog} aria-labelledby="gallery-modal-title" onClose={()=>setSelected(null)} onCancel={()=>setSelected(null)} onClick={event=>{if(event.target===event.currentTarget)setSelected(null);}} className="fixed m-auto max-h-[90dvh] w-[95vw] max-w-6xl overflow-auto rounded-2xl border border-white/20 bg-zinc-950 p-0 text-white backdrop:bg-black/90"><div className="p-4 sm:p-6"><div className="mb-4 flex items-start justify-between gap-4"><h2 id="gallery-modal-title" className="text-xl font-bold">{selectedCaption.title}</h2><button type="button" onClick={()=>setSelected(null)} className="min-h-11 rounded-lg border border-white/30 px-4 py-2 text-sm font-bold">Close</button></div><img src={selected.url} alt={selected.alt} className="mx-auto max-h-[65dvh] max-w-full object-contain" />{galleryProjectLabel(selectedCaption.projectType)&&<p className="mt-5 inline-block rounded border border-blue-300/40 px-3 py-2 text-sm text-blue-200">{galleryProjectLabel(selectedCaption.projectType)}</p>}<p className="mt-4 whitespace-pre-line text-base leading-8 text-zinc-300">{selectedCaption.description || "Description coming soon."}</p></div></dialog>}
 </div>;
}
