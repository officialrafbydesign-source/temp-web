"use client";
import { useState } from "react";
import TrackPromoMedia from "./TrackPromoMedia";
import { promoMedia } from "@/lib/musicPresentation";
export default function TrackVideoMedia({ title, musicVideoUrl, promoUrl, artwork }: { title: string; musicVideoUrl?: string | null; promoUrl?: string | null; artwork?: string | null }) {
  const [active, setActive] = useState<"music" | "promo" | null>(null);
  if (!promoMedia(musicVideoUrl)) return <TrackPromoMedia title={title} promoUrl={promoUrl} artwork={artwork} />;
  return <div className="min-w-0 space-y-5" aria-label={`${title} videos`}>
    <TrackPromoMedia title={title} promoUrl={musicVideoUrl} artwork={artwork} mediaLabel="Music video" playbackActive={active !== "promo"} onPlaybackStart={() => setActive("music")} />
    {promoMedia(promoUrl) && <TrackPromoMedia title={title} promoUrl={promoUrl} artwork={artwork} playbackActive={active !== "music"} onPlaybackStart={() => setActive("promo")} />}
  </div>;
}
