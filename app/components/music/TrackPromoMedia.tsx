"use client";
import { useEffect, useRef, useState } from "react";
import { promoMedia } from "@/lib/musicPresentation";
import { useAudioStore } from "@/lib/audioStore";

export default function TrackPromoMedia({ title, promoUrl, artwork, compact = false }: { title: string; promoUrl?: string | null; artwork?: string | null; compact?: boolean }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const [loadYoutube, setLoadYoutube] = useState(false);
  const pauseAudio = useAudioStore(state => state.pause);
  const audioPlaying = useAudioStore(state => state.playing);
  const videoRef = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (audioPlaying) { videoRef.current?.pause(); setLoadYoutube(false); }
  }, [audioPlaying]);
  const media = failedUrl !== promoUrl ? promoMedia(promoUrl) : null;
  return <div className="overflow-hidden rounded-2xl border border-white/15 bg-black shadow-2xl">
    {media?.kind === "video" ? <video ref={videoRef} key={media.url} controls playsInline preload="none" poster={artwork || undefined} onPlay={pauseAudio} onError={() => setFailedUrl(promoUrl || null)} className="aspect-video w-full bg-black object-contain" aria-label={`${title} promo clip`}><source src={media.url} />Your browser cannot play this clip.</video>
      : media?.kind === "youtube" ? loadYoutube ? <iframe key={media.url} src={media.url} title={`${title} promo clip`} allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" className="aspect-video w-full border-0" />
        : <button type="button" onClick={() => { pauseAudio(); setLoadYoutube(true); }} className="group relative flex aspect-video w-full items-center justify-center overflow-hidden bg-zinc-950" aria-label={`Watch ${title} promo clip`}>{artwork && <img src={artwork} alt="" className="absolute inset-0 h-full w-full object-cover opacity-35" />}<span className="relative rounded-full border border-white/30 bg-black/70 px-6 py-4 font-bold text-white group-hover:border-emerald-300">Watch promo clip</span></button>
      : <div className={`relative flex aspect-video items-center justify-center overflow-hidden bg-gradient-to-br from-emerald-950/70 via-zinc-950 to-black ${compact ? "max-h-80" : ""}`}>
        {artwork ? <><img src={artwork} alt="" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-20 blur-2xl" /><img src={artwork} alt={`${title} artwork`} className="relative h-[88%] max-w-[70%] rounded-lg object-contain shadow-2xl" /></> : <span className="px-6 text-center text-xl font-bold text-emerald-100">{title}</span>}
      </div>}
    {media && <div className="flex items-center justify-between border-t border-white/10 px-4 py-3 text-sm text-zinc-400"><span>Promo clip</span><span>{title}</span></div>}
  </div>;
}
