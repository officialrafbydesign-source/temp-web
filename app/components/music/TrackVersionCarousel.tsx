"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { musicDuration, musicPrice } from "@/lib/musicPresentation";

type Track = {
  id: string;
  title: string;
  duration?: number | null;
  coverUrl?: string | null;
  price: number | null;
  sellIndividually: boolean;
};

export default function TrackVersionCarousel({ tracks, selectedId, coverUrl, onSelect }: {
  tracks: Track[];
  selectedId: string;
  coverUrl?: string | null;
  onSelect: (id: string) => void;
}) {
  const id = useId();
  const rowRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ previous: false, next: false });

  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const update = () => setPosition({
      previous: row.scrollLeft > 2,
      next: row.scrollLeft + row.clientWidth < row.scrollWidth - 2,
    });
    update();
    row.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(row);
    for (const child of row.children) observer.observe(child);
    return () => { row.removeEventListener("scroll", update); observer.disconnect(); };
  }, [tracks]);

  function move(direction: number) {
    const row = rowRef.current;
    if (!row) return;
    const card = row.firstElementChild as HTMLElement | null;
    const step = card ? card.offsetWidth + 12 : row.clientWidth;
    row.scrollBy({ left: direction * step, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }

  return <section className="mb-7 min-w-0" aria-labelledby={`${id}-heading`}>
    <div className="mb-4 flex items-center justify-between gap-4">
      <h2 id={`${id}-heading`} className="text-2xl font-black">Tracklist</h2>
      <div className="flex shrink-0 gap-2">
        <button type="button" aria-label="Scroll tracklist left" aria-controls={`${id}-cards`} disabled={!position.previous} onClick={() => move(-1)} className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/25 hover:border-emerald-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-300 disabled:cursor-default disabled:opacity-30"><ChevronLeft aria-hidden="true" size={22} /></button>
        <button type="button" aria-label="Scroll tracklist right" aria-controls={`${id}-cards`} disabled={!position.next} onClick={() => move(1)} className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/25 hover:border-emerald-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-300 disabled:cursor-default disabled:opacity-30"><ChevronRight aria-hidden="true" size={22} /></button>
      </div>
    </div>
    <p className="mb-5 text-base leading-7 text-zinc-400">click an individual track to see purchase options for that track</p>
    <div ref={rowRef} id={`${id}-cards`} role="group" aria-label="Track choices" className="flex min-w-0 snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain pb-3 [scrollbar-color:#52525b_transparent] [scrollbar-width:thin]">
      {tracks.map((track, index) => <button key={track.id} type="button" aria-pressed={selectedId === track.id} onClick={() => onSelect(track.id)} onKeyDown={event => {
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
        event.preventDefault();
        const next = event.key === "Home" ? 0 : event.key === "End" ? tracks.length - 1 : Math.min(tracks.length - 1, Math.max(0, index + (event.key === "ArrowRight" ? 1 : -1)));
        (rowRef.current?.children[next] as HTMLElement | undefined)?.focus();
      }} className={`flex min-w-0 shrink-0 basis-[85%] snap-start items-center gap-4 rounded-xl border p-4 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-300 sm:basis-[calc((100%_-_12px)/2)] lg:basis-[calc((100%_-_24px)/3)] ${selectedId === track.id ? "border-emerald-300 bg-emerald-300/10" : "border-white/15 bg-black/40 hover:border-white/40"}`}>
        {(track.coverUrl || coverUrl) && <img src={track.coverUrl || coverUrl!} alt="" className="h-14 w-14 shrink-0 rounded-lg object-cover" />}
        <span className="min-w-0"><span className="block break-words text-base font-bold">{track.title}</span><span className="mt-1 block text-sm text-zinc-400">{[musicDuration(track.duration), track.sellIndividually && Number(track.price) > 0 ? musicPrice(Number(track.price)) : "Part of full release"].filter(Boolean).join(" · ")}</span></span>
      </button>)}
    </div>
  </section>;
}
