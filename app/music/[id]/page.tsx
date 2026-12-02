"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useAudioStore } from "@/lib/audioStore";
import MusicHubFrame from "@/components/music/MusicHubFrame";
import TrackPromoMedia from "@/components/music/TrackPromoMedia";
import TrackPageActions from "@/components/music/TrackPageActions";
import ReleasePurchaseActions from "@/components/music/ReleasePurchaseActions";
import MusicExtras from "@/components/music/MusicExtras";
import { hubLinks } from "@/lib/musicHub";
import { musicTrackPath } from "@/lib/musicTrackLinks";
import { musicDuration, musicPrice, orderedRecordingVersions, recordingLabel } from "@/lib/musicPresentation";

type Song = { id: string; title: string; trackNo?: number | null; duration?: number | null; audioUrl: string | null; promoVideoUrl?: string | null; coverUrl?: string | null; price: number | null; sellIndividually: boolean };
type Product = { id: string; price: number; itemType: string; stock: number | null; release: { id: string; title: string; type: string; coverUrl: string | null; description?: string | null; genre?: string | null; releaseDate?: string | null; catalogNo?: string | null; standardLinks?: unknown; packageNote?: string | null; artist: { id: string; name: string; slug?: string | null; isProfilePublished?: boolean }; songs: Song[] } };

export default function MusicReleaseDetailPage() {
  const params = useParams<{ id: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [selectedId, setSelectedId] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const playTrack = useAudioStore(state => state.playTrack);
  const pause = useAudioStore(state => state.pause);
  const playingId = useAudioStore(state => state.playing ? state.queue[state.currentIndex]?.id : null);

  useEffect(() => {
    const controller = new AbortController(); setLoading(true); setError(""); setProduct(null); setSelectedId("");
    fetch(`/api/music/release/${encodeURIComponent(params.id)}`, { cache: "no-store", signal: controller.signal }).then(async response => {
      const data = await response.json();
      if (!response.ok || !data?.release || !Array.isArray(data.release.songs)) throw new Error(data?.error || "This release is not available.");
      setProduct(data);
    }).catch(error => { if (error.name !== "AbortError") setError(error.message || "We could not load this release."); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [params.id]);

  if (loading) return <MusicHubFrame><div role="status" className="mx-auto max-w-6xl py-16 text-zinc-400">Loading release…</div></MusicHubFrame>;
  if (!product || error) return <MusicHubFrame><section className="mx-auto max-w-3xl rounded-2xl border border-white/15 bg-black/60 p-8"><h1 className="text-3xl font-black">Release unavailable</h1><p className="mt-4 text-zinc-300">{error}</p><Link href="/music" className="mt-6 inline-block text-emerald-200 underline">Return to the music shop</Link></section></MusicHubFrame>;
  const release = product.release;
  const single = release.type.toLowerCase() === "single";
  const songs = orderedRecordingVersions(release.songs, single);
  const selected = songs.find(song => song.id === selectedId) || songs[0];
  const artist = release.artist;
  const links = hubLinks(release.standardLinks);
  const date = release.releaseDate ? new Date(release.releaseDate) : null;
  const metadata = [release.genre, date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : null, release.catalogNo].filter(Boolean);
  const artistName = artist?.isProfilePublished ? <Link href={`/music/artists/${encodeURIComponent(artist.slug || artist.id)}`} className="hover:text-emerald-200">{artist.name}</Link> : artist?.name || "Artist";
  function play(song: Song) {
    if (!song.audioUrl) return;
    if (playingId === song.id) { pause(); return; }
    const queue = songs.filter(item => item.audioUrl).map(item => ({ id: item.id, type: "music" as const, url: item.audioUrl!, title: item.title, subtitle: artist?.name || "", artwork: item.coverUrl || release.coverUrl || undefined }));
    const item = queue.find(item => item.id === song.id);
    if (item) playTrack(item, queue);
  }

  return <MusicHubFrame><div className="mx-auto max-w-6xl">
    <nav aria-label="Music navigation" className="mb-8 flex items-center gap-3 text-sm text-zinc-400"><Link href="/music" className="hover:text-white">Music shop</Link><span aria-hidden="true">/</span><span className="capitalize">{release.type}</span></nav>
    <header className="mb-8 flex items-start gap-5 border-b border-white/15 pb-8">
      {single && release.coverUrl && <img src={release.coverUrl} alt={`${release.title} cover`} className="h-20 w-20 shrink-0 rounded-xl border border-white/15 object-cover sm:h-24 sm:w-24" />}
      <div className="min-w-0"><p className="mb-3 text-sm font-bold uppercase tracking-[0.2em] text-emerald-300">{release.type}</p><h1 className="break-words text-3xl font-black tracking-tight sm:text-5xl lg:text-6xl">{release.title}</h1><p className="mt-3 text-xl text-zinc-300">{artistName}</p>{metadata.length > 0 && <p className="mt-3 text-sm leading-6 text-zinc-400">{metadata.join(" · ")}</p>}</div>
    </header>

    {single && selected ? <>
      {songs.length > 1 && <section className="mb-7" aria-labelledby="versions-heading"><div className="mb-5"><h2 id="versions-heading" className="text-2xl font-black">Choose a version</h2><p className="mt-2 text-base text-zinc-400">Each recording is listed separately. MP3 and WAV are file formats for the recording you choose.</p></div><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{songs.map(song => <button type="button" key={song.id} onClick={() => { if (selected.id !== song.id) pause(); setSelectedId(song.id); }} aria-pressed={selected.id === song.id} className={`flex min-w-0 items-center gap-4 rounded-xl border p-4 text-left transition ${selected.id === song.id ? "border-emerald-300 bg-emerald-300/10" : "border-white/15 bg-black/40 hover:border-white/40"}`}>{(song.coverUrl || release.coverUrl) && <img src={song.coverUrl || release.coverUrl!} alt="" className="h-14 w-14 shrink-0 rounded-lg object-cover" />}<span className="min-w-0"><span className="block text-sm text-emerald-200">{recordingLabel(song.title)}</span><span className="mt-1 block break-words text-base font-bold">{song.title}</span><span className="mt-1 block text-sm text-zinc-400">{musicDuration(song.duration)}{song.sellIndividually && Number(song.price) > 0 ? ` · ${musicPrice(Number(song.price))}` : " · Part of full release"}</span></span></button>)}</div></section>}
      <section className="grid items-start gap-7 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]" aria-label="Selected recording">
        <TrackPromoMedia key={selected.id} title={selected.title} promoUrl={selected.promoVideoUrl} artwork={selected.coverUrl || release.coverUrl} />
        <div className="min-w-0 rounded-2xl border border-white/15 bg-black/60 p-5 sm:p-7"><p className="text-sm font-bold uppercase tracking-wider text-emerald-200">{recordingLabel(selected.title)}</p><h2 className="mt-3 break-words text-2xl font-black sm:text-3xl">{selected.title}</h2><p className="mt-2 text-sm text-zinc-400">Selected recording{musicDuration(selected.duration) ? ` · ${musicDuration(selected.duration)}` : ""}</p>
          <TrackPageActions key={selected.id} track={{ ...selected, artistName: artist?.name || "", release: { id: release.id, title: release.title, coverUrl: release.coverUrl, type: release.type, songCount: songs.length }, product }} />
        </div>
      </section>

    </> : <section className="grid items-start gap-8 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
      <div className="mx-auto w-full max-w-sm overflow-hidden rounded-2xl border border-white/15 bg-zinc-950 shadow-2xl">{release.coverUrl ? <img src={release.coverUrl} alt={`${release.title} artwork`} className="aspect-square w-full object-cover" /> : <div className="flex aspect-square items-center justify-center p-6 text-center text-2xl font-bold text-emerald-100">{release.title}</div>}</div>
      <div className="rounded-2xl border border-white/15 bg-black/60 p-6 sm:p-8"><h2 className="text-2xl font-black">The complete {release.type === "album" ? "album" : "project"}</h2><p className="mt-3 mb-7 text-base leading-7 text-zinc-300">{release.description || `${songs.length} tracks by ${artist?.name || "the artist"}. Listen below, or open a song for its promo clip and individual purchase options.`}</p><ReleasePurchaseActions product={product} /><button type="button" disabled={!songs.some(song => song.audioUrl)} onClick={() => { const first = songs.find(song => song.audioUrl); if (first) play(first); }} className="mt-4 min-h-12 w-full rounded-xl border border-white/25 px-5 py-3 text-base font-bold hover:border-emerald-300 disabled:opacity-40">Play release</button></div>
    </section>}

    {!single && <section className="mt-12" aria-labelledby="tracklist-heading"><div className="mb-5 flex items-end justify-between border-b border-white/15 pb-5"><h2 id="tracklist-heading" className="text-2xl font-black sm:text-3xl">Tracklist</h2><span className="text-sm text-zinc-400">{songs.length} tracks</span></div><div className="divide-y divide-white/10">{songs.map((song, index) => <article key={song.id} className="flex items-center gap-3 py-4 sm:gap-5"><span className="w-6 shrink-0 text-sm tabular-nums text-zinc-500">{String(index + 1).padStart(2, "0")}</span><button type="button" onClick={() => play(song)} disabled={!song.audioUrl} aria-label={`${playingId === song.id ? "Pause" : "Play"} ${song.title}`} aria-pressed={playingId === song.id} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/5 text-base hover:border-emerald-300 disabled:opacity-30">{playingId === song.id ? "Ⅱ" : "▶"}</button><div className="min-w-0 flex-1"><h3 className="break-words text-base font-bold sm:text-lg"><Link href={musicTrackPath(song.id)} className="hover:text-emerald-200">{song.title}</Link></h3><p className="mt-1 text-sm text-zinc-400">{artist?.name}{recordingLabel(song.title) !== "Original version" ? ` · ${recordingLabel(song.title)}` : ""}</p></div><span className="hidden text-sm tabular-nums text-zinc-400 sm:block">{musicDuration(song.duration)}</span><span className="shrink-0 text-sm font-bold text-emerald-200">{song.sellIndividually && Number(song.price) > 0 ? musicPrice(Number(song.price)) : "Release only"}</span></article>)}</div>{!songs.length && <p className="py-8 text-zinc-400">The tracklist is being prepared.</p>}</section>}

    {(links.length > 0 || (single && release.description) || release.packageNote) && <section className="mt-10 grid gap-6 border-t border-white/15 pt-8 md:grid-cols-2">{single && release.description && <p className="whitespace-pre-line text-base leading-8 text-zinc-300">{release.description}</p>}{release.packageNote && <div><h2 className="text-lg font-bold">About this edition</h2><p className="mt-3 whitespace-pre-line text-base leading-7 text-zinc-300">{release.packageNote}</p></div>}{links.length > 0 && <nav aria-label="Listen on other platforms"><h2 className="text-base font-bold text-zinc-300">Also available on</h2><div className="mt-4 flex flex-wrap gap-3">{links.map(link => <a href={link.url} key={link.url} target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/20 px-4 py-3 text-sm font-semibold hover:border-emerald-300">{link.label}</a>)}</div></nav>}</section>}
    <MusicExtras releaseId={release.id} returnTo={`/music/${encodeURIComponent(release.id)}`} title="Artwork, videos & extras" />
  </div></MusicHubFrame>;
}
