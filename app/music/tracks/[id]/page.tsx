import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import MusicHubFrame from "@/components/music/MusicHubFrame";
import TrackPageActions from "@/components/music/TrackPageActions";
import TrackVideoMedia from "@/components/music/TrackVideoMedia";
import TrackShareLinks from "@/components/music/TrackShareLinks";
import { getPublicMusicTrack, getOtherMusicAppearances } from "@/lib/musicTracksServer";
import { hubLinks } from "@/lib/musicHub";
import { MUSIC_SITE_ORIGIN, musicTrackUrl, musicTrackPath } from "@/lib/musicTrackLinks";
import { musicDuration, orderedRecordingVersions, recordingMediaUrls } from "@/lib/musicPresentation";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ download?: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const track = await getPublicMusicTrack(id);
  if (!track) return { title: "Track unavailable | RAF By Design", robots: { index: false, follow: false } };
  const title = `${track.title} — ${track.artist.name}`;
  const description = `Watch the promo, listen to ${track.title} by ${track.artist.name}, and find the available MP3 and WAV purchase options at RAF By Design.`;
  const url = musicTrackUrl(track.id);
  const artwork = track.coverUrl || track.release.coverUrl;
  const images = artwork ? [{ url: new URL(artwork, MUSIC_SITE_ORIGIN).href, alt: `${track.title} artwork` }] : [];
  return { title: `${title} | RAF By Design`, description, alternates: { canonical: url }, openGraph: { title, description, url, siteName: "RAF By Design", type: "music.song", images }, twitter: { card: "summary_large_image", title, description, images: images.map(image => image.url) } };
}
export default async function MusicTrackPage({ params, searchParams }: Props) {
  const { id } = await params;
  const track = await getPublicMusicTrack(id);
  if (!track?.release.product) notFound();
  const product = track.release.product;
  const { download } = await searchParams;
  const downloadMessage = download === "purchase-required" ? "Sign in with the account used for your purchase, or buy this recording below." : download === "pending" ? "Your purchase is recorded, but the file is not available yet." : download === "unavailable" ? "The download could not be prepared. Try again or open your account." : "";
  const release = track.release;
  const single = release.type === "single";
  const artwork = track.coverUrl || release.coverUrl;
  const links = hubLinks(release.standardLinks);
  const siblings = orderedRecordingVersions(release.songs || [], single);
  const appearances = await getOtherMusicAppearances(track).catch(() => []);
  return <MusicHubFrame><div className="mx-auto max-w-6xl">
    <nav aria-label="Music navigation" className="mb-8 flex flex-wrap gap-x-3 gap-y-2 text-sm text-zinc-400"><Link href="/music" className="hover:text-white">Music shop</Link><span aria-hidden="true">/</span><Link href={`/music/${encodeURIComponent(release.id)}`} className="hover:text-white">{release.title}</Link></nav>
    <header className="mb-8 flex items-start gap-5 border-b border-white/15 pb-8">{artwork && <img src={artwork} alt={`${track.title} cover`} className="h-20 w-20 shrink-0 rounded-xl border border-white/15 object-cover sm:h-24 sm:w-24" />}<div className="min-w-0"><p className="mb-3 text-sm font-bold uppercase tracking-[0.2em] text-emerald-300">{single ? "Single track" : "From the project"}</p><h1 className="break-words text-3xl font-black leading-tight tracking-tight sm:text-4xl lg:text-5xl">{track.title}</h1><p className="mt-3 text-xl text-zinc-300">{track.artist.isProfilePublished ? <Link className="hover:text-emerald-200" href={`/music/artists/${encodeURIComponent(track.artist.slug || track.artist.id)}`}>{track.artist.name}</Link> : track.artist.name}</p></div></header>
    <article className="grid items-start gap-7 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <TrackVideoMedia key={track.id} title={track.title} musicVideoUrl={recordingMediaUrls(track, release.songs || [], track.artist.name).musicVideoUrl} promoUrl={recordingMediaUrls(track, release.songs || [], track.artist.name).promoVideoUrl} artwork={artwork} />
      <div className="min-w-0 rounded-2xl border border-white/15 bg-black/60 p-5 sm:p-7"><p className="text-sm font-bold uppercase tracking-wider text-emerald-200">{track.title}</p><h2 className="mt-3 text-2xl font-black">Listen &amp; buy</h2><p className="mt-3 text-base leading-7 text-zinc-400">From <Link className="text-zinc-200 underline underline-offset-4" href={`/music/${encodeURIComponent(release.id)}`}>{release.title}</Link>{musicDuration(track.duration) ? ` · ${musicDuration(track.duration)}` : ""}</p>{downloadMessage && <p role="status" className="mt-4 rounded-lg border border-amber-300/40 bg-amber-950/30 p-4 text-sm leading-6 text-amber-100">{downloadMessage}</p>}<TrackPageActions track={{ ...track, artistName: track.artist.name, release: { id: release.id, title: release.title, coverUrl: release.coverUrl, type: release.type, songCount: release._count.songs }, product }} /></div>
    </article>
    {single && siblings.length > 1 && <section className="mt-10 border-t border-white/15 pt-8"><h2 className="text-2xl font-black">Versions in this single</h2><div className="mt-5 flex flex-wrap gap-3">{siblings.map(song => <Link key={song.id} href={musicTrackPath(song.id)} aria-current={song.id === track.id ? "page" : undefined} className={`rounded-xl border px-5 py-4 text-base font-bold ${song.id === track.id ? "border-emerald-300 bg-emerald-300/10 text-emerald-100" : "border-white/20 text-zinc-300 hover:border-white/40"}`}>{song.title}</Link>)}</div></section>}
    {appearances.length > 0 && <section className="mt-10 border-t border-white/15 pt-8"><h2 className="text-2xl font-black">Also appears on</h2><p className="mt-2 text-base text-zinc-400">The same recording is also part of these releases.</p><div className="mt-5 grid gap-3 sm:grid-cols-2">{appearances.map(song => <Link key={song.id} href={musicTrackPath(song.id)} className="flex items-center gap-4 rounded-xl border border-white/15 bg-black/30 p-4 hover:border-emerald-300">{song.release.coverUrl && <img src={song.release.coverUrl} alt="" className="h-14 w-14 rounded-lg object-cover" />}<span><span className="block text-base font-bold">{song.title}</span><span className="mt-1 block text-sm text-zinc-400">{song.release.title}</span></span></Link>)}</div></section>}
    <div className="mt-10 grid gap-8 border-t border-white/15 pt-8 sm:grid-cols-2"><div><h2 className="mb-4 text-base font-bold">Share this track</h2><TrackShareLinks id={track.id} /></div>{links.length > 0 && <nav aria-label="Other listening options"><h2 className="mb-4 text-base font-bold">{release._count.songs === 1 ? "Also available on" : "Find the release on"}</h2><div className="flex flex-wrap gap-3">{links.map(link => <a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/20 px-4 py-3 text-sm font-semibold hover:border-emerald-300">{link.label}</a>)}</div></nav>}</div>
  </div></MusicHubFrame>;
}
