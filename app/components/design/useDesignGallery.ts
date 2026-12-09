"use client";
import { useEffect, useState } from "react";
import { gallerySections, type GalleryCaption, type GalleryImage } from "@/lib/designGallery";
export default function useDesignGallery() {
 const [sections,setSections] = useState(() => gallerySections([]));
 const [captions,setCaptions] = useState<Record<string, GalleryCaption>>({});
 const [loading,setLoading] = useState(true), [captionsReady,setCaptionsReady] = useState(false);
 useEffect(() => {
  const controller = new AbortController();
  const assets = fetch("/api/gallery?folder=design/gallery",{signal:controller.signal}).then(async response => response.ok ? (await response.json()).images : []).catch(() => []);
  const content = fetch("/api/design-gallery-content",{cache:"no-store",signal:controller.signal}).then(async response => {
   if (!response.ok) throw Error(); const data=await response.json(); if(!Array.isArray(data.captions)) throw Error(); return data.captions as GalleryCaption[];
  }).catch(() => null);
  Promise.all([assets,content]).then(([images,rows]) => {
   if (controller.signal.aborted) return;
   setSections(gallerySections(images));
   if (rows) { setCaptions(Object.fromEntries(rows.map(row=>[row.key,row]))); setCaptionsReady(true); }
   setLoading(false);
  });
  return () => controller.abort();
 },[]);
 function addUploadedImage(image: {publicId:string;url:string;title:string;category:string}) {
  const row:GalleryImage={url:image.url,alt:image.title,title:image.title,key:`cloudinary:${image.publicId}`};
  setSections(old=>{
   const index=old.findIndex(section=>section.service===image.category);
   if(index<0)return [...old,{service:image.category,images:[row]}];
   return old.map((section,i)=>i===index?{...section,images:[row,...section.images.filter(existing=>existing.key!==row.key&&existing.url!==row.url)]}:section);
  });
 }
 return {sections,captions,setCaptions,loading,captionsReady,addUploadedImage};
}
