"use client";
import { useEffect, useMemo, useState } from "react";
import { gallerySections, type GalleryCaption, type GalleryImage } from "@/lib/designGallery";
import { applyGalleryOrder, emptyGalleryOrder, parseGalleryOrder, type GalleryOrderState } from "@/lib/galleryOrder";
export default function useDesignGallery() {
 const [rawSections,setSections] = useState(() => gallerySections([]));
 const [order,setOrder] = useState<GalleryOrderState>({value:emptyGalleryOrder(),updatedAt:null});
 const sections=useMemo(()=>applyGalleryOrder(rawSections,order.value),[rawSections,order]);
 const [assetsReady,setAssetsReady]=useState(false);
 const [captions,setCaptions] = useState<Record<string, GalleryCaption>>({});
 const [loading,setLoading] = useState(true), [captionsReady,setCaptionsReady] = useState(false);
 useEffect(() => {
  const controller = new AbortController();
  const assets = fetch("/api/gallery?folder=design/gallery",{signal:controller.signal}).then(async response => { if(!response.ok)return {images:[],ready:false};const data=await response.json();return Array.isArray(data.images)?{images:data.images,ready:true}:{images:[],ready:false}; }).catch(() => ({images:[],ready:false}));
  const content = fetch("/api/design-gallery-content",{cache:"no-store",signal:controller.signal}).then(async response => {
   if (!response.ok) throw Error(); const data=await response.json(); if(!Array.isArray(data.captions)) throw Error(); return data as {captions:GalleryCaption[];order?:GalleryOrderState};
  }).catch(() => null);
  Promise.all([assets,content]).then(([assets,content]) => {
   if (controller.signal.aborted) return;
   setSections(gallerySections(assets.images)); setAssetsReady(assets.ready);
   if (content) { setCaptions(Object.fromEntries(content.captions.map(row=>[row.key,row])));
    try { if(content.order) setOrder({value:parseGalleryOrder(content.order.value),updatedAt:content.order.updatedAt}); } catch {}
    setCaptionsReady(true); }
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
 return {sections,order,setOrder,assetsReady,captions,setCaptions,loading,captionsReady,addUploadedImage};
}
