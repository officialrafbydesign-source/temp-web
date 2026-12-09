import "server-only";
import { prisma } from "@/lib/prisma";
import { PUBLIC_CATALOGUE_WHERE } from "@/lib/catalogueVisibility";
import { promoMedia, recordingMediaFamily, recordingMediaUrls } from "@/lib/musicPresentation";

type MediaTrack = { id: string; title: string; artistId?: string; trackNo?: number | string | null; promoVideoUrl?: string | null; musicVideoUrl?: string | null };
// Display media only: purchases, recording IDs, prices and saved admin fields stay separate.
export async function withSharedMusicMedia<T extends MediaTrack>(tracks: readonly T[], artist: { id: string; name: string }): Promise<T[]> {
  const belongs = (track: MediaTrack) => !track.artistId || track.artistId === artist.id;
  const localDonors = tracks.filter(belongs);
  const local = tracks.map(track => belongs(track) ? { ...track, ...recordingMediaUrls(track, localDonors, artist.name) } : { ...track });
  const missing = local.filter(track => belongs(track) && (!promoMedia(track.promoVideoUrl) || !promoMedia(track.musicVideoUrl)));
  if (!missing.length) return local;
  const prefixes = [...new Set(missing.map(track => recordingMediaFamily(track.title, artist.name)))].filter(Boolean);
  if (!prefixes.length) return local;
  let donors: MediaTrack[];
  try {
    donors = await prisma.song.findMany({
      where: {
        artistId: artist.id,
        release: { product: { is: PUBLIC_CATALOGUE_WHERE } },
        AND: [
          { OR: prefixes.map(prefix => ({ title: { startsWith: prefix, mode: "insensitive" as const } })) },
          { OR: [{ promoVideoUrl: { not: null } }, { musicVideoUrl: { not: null } }] },
        ],
      },
      select: { id: true, title: true, trackNo: true, promoVideoUrl: true, musicVideoUrl: true },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }], take: 500,
    });
  } catch {
    console.error("Shared music media lookup unavailable; keeping the recording's existing media.");
    return local;
  }
  return local.map(track => belongs(track) ? { ...track, ...recordingMediaUrls(track, donors, artist.name) } : track);
}
