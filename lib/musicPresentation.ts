export type PreferredMusicFormat = "mp3" | "wav";
export function preferredMusicFormat(value: unknown): PreferredMusicFormat {
  return value === "wav" ? "wav" : "mp3";
}
export function normalizeDigitalMusicCart<T extends { id: string; type: string; quantity: number; itemType?: string; preferredFormat?: string; variant?: string; licenseId?: string }>(items: T[]): T[] {
  const result: T[] = [];
  for (const item of items) {
    if (item.type !== "music" || item.itemType === "PHYSICAL") { result.push(item); continue; }
    const normalized = { ...item, quantity: 1, preferredFormat: preferredMusicFormat(item.preferredFormat) };
    const index = result.findIndex(existing => existing.type === "music" && existing.itemType !== "PHYSICAL" && existing.id === item.id && existing.variant === item.variant && existing.licenseId === item.licenseId);
    if (index < 0) result.push(normalized); else result[index] = normalized;
  }
  return result;
}
export function publicMusicMediaUrl(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const url = new URL(value.trim());
    if (!["https:", "http:"].includes(url.protocol) || url.username || url.password || /(?:x-amz-|signature|token)/i.test(url.search)) return null;
    return url.href;
  } catch { return null; }
}
export function promoMedia(value: unknown): { kind: "video" | "youtube"; url: string } | null {
  // Public promo objects in the existing raf-media bucket can be pasted as keys.
  if (typeof value === "string" && value.trim().startsWith("music/promo clips/")) {
    const key = value.trim();
    if (key.split("/").some(part => part === "." || part === "..") || /[?#\\]/.test(key)) return null;
    value = "https://pub-8494bca8e27d43e9b31322d1b7a4dba1.r2.dev/" + key.split("/").map(part => encodeURIComponent(part)).join("/");
  }
  const safe = publicMusicMediaUrl(value);
  if (!safe) return null;
  const url = new URL(safe);
  const host = url.hostname.toLowerCase();
  const youtube = host === "youtu.be" ? url.pathname.slice(1).split("/")[0]
    : ["youtube.com", "www.youtube.com", "m.youtube.com", "www.youtube-nocookie.com"].includes(host)
      ? url.searchParams.get("v") || url.pathname.match(/^\/(?:embed|shorts)\/([\w-]+)/)?.[1] : null;
  if (youtube && /^[\w-]{11}$/.test(youtube)) return { kind: "youtube", url: `https://www.youtube-nocookie.com/embed/${youtube}?rel=0` };
  if (/\.(mp4|webm|m4v)$/i.test(url.pathname)) return { kind: "video", url: safe };
  return null;
}
export function recordingLabel(title: string) {
  if (/instrumental/i.test(title)) return "Instrumental";
  if (/a\s?cap+p?ella|acapella/i.test(title)) return "Acapella";
  if (/radio|\bclean\b|\bedit\b/i.test(title)) return /radio/i.test(title) ? "Radio edit" : "Edit";
  if (/extended/i.test(title)) return "Extended version";
  if (/remix/i.test(title)) return "Remix";
  return "Original version";
}
export function orderedRecordingVersions<T extends { title: string; trackNo?: number | null }>(songs: T[], single: boolean) {
  return [...songs].sort((a, b) => {
    if (single) {
      const main = Number(recordingLabel(a.title) !== "Original version") - Number(recordingLabel(b.title) !== "Original version");
      if (main) return main;
    }
    return (a.trackNo ?? Number.MAX_SAFE_INTEGER) - (b.trackNo ?? Number.MAX_SAFE_INTEGER);
  });
}
export function musicDuration(seconds?: number | null) {
  return seconds && seconds > 0 ? `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}` : "";
}
export const musicPrice = (price: number) => new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(price);

// A separate optional field preserves the track's existing promo URL.
export function musicVideoUrlInput(value: unknown): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;
  if (typeof value !== "string" || value.length > 2048 || !promoMedia(value.trim())) throw new Error("Use a public MP4/WebM or YouTube URL for the music video.");
  return value.trim();
}

// Only known suffix labels belong to one single's promo family. Different song names
// (including Remix titles) never inherit merely because they share a release.
export function recordingPromoFamily(title: string): string {
  let value = title.normalize("NFKC").trim().replace(/\s+/g, " ");
  const label = "(?:radio\\s+edit|edit|instrumental|a\\s?cap+p?ella|acapella|extended(?:\\s+version)?|original(?:\\s+version)?|clean(?:\\s+version)?|explicit(?:\\s+version)?)";
  const bracket = new RegExp("\\s*[\\[(]\\s*" + label + "\\s*[\\])]\\s*$", "i");
  const suffix = new RegExp("(?:\\s+[-–—:]\\s*|\\s+)" + label + "$", "i");
  for (;;) { const next = value.replace(bracket, "").replace(suffix, "").trim(); if (!next || next === value) break; value = next; }
  return value.toLowerCase();
}
type PromoRecording = { title: string; promoVideoUrl?: string | null; trackNo?: number | string | null };
export function recordingPromoUrl(track: PromoRecording, siblings: readonly PromoRecording[], single: boolean): string | null {
  if (track.promoVideoUrl?.trim()) return track.promoVideoUrl;
  if (!single) return null;
  const family = recordingPromoFamily(track.title);
  const candidates = siblings.filter(item => recordingPromoFamily(item.title) === family && promoMedia(item.promoVideoUrl));
  const exact = (item: PromoRecording) => item.title.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase() === family ? 0 : 1;
  candidates.sort((a,b) => exact(a) - exact(b) || (Number(a.trackNo) || Number.MAX_SAFE_INTEGER) - (Number(b.trackNo) || Number.MAX_SAFE_INTEGER));
  return candidates[0]?.promoVideoUrl || null;
}

type MediaRecording = PromoRecording & { id?: string; artistId?: string; musicVideoUrl?: string | null };
export function recordingMediaFamily(title: string, artistName = ""): string {
  const family = recordingPromoFamily(title);
  // Explicitly authorised exception: Trexx's Journey and Journey Remix share media.
  return artistName.trim().toLowerCase() === "trexx" && ["journey", "journey remix", "journey (remix)"].includes(family) ? "journey" : family;
}
export function recordingMediaUrls(track: MediaRecording, candidates: readonly MediaRecording[], artistName = "") {
  const family = recordingMediaFamily(track.title, artistName);
  const exact = recordingPromoFamily(track.title);
  const donors = candidates.filter(item => (!track.artistId || !item.artistId || track.artistId === item.artistId) && recordingMediaFamily(item.title, artistName) === family).slice().sort((a,b) => {
    const priority = (item: MediaRecording) => {
      const title = item.title.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
      return title === exact ? 0 : title === family ? 1 : 2;
    };
    return priority(a)-priority(b) || (Number(a.trackNo)||Number.MAX_SAFE_INTEGER)-(Number(b.trackNo)||Number.MAX_SAFE_INTEGER) || (a.id || "").localeCompare(b.id || "");
  });
  const resolve = (field: "promoVideoUrl" | "musicVideoUrl") => track[field]?.trim() ? track[field]! : donors.find(item => promoMedia(item[field]))?.[field] || null;
  return { promoVideoUrl: resolve("promoVideoUrl"), musicVideoUrl: resolve("musicVideoUrl") };
}
