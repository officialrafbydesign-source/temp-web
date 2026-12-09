import { musicDownloadFilesInput, type MusicDownloadFiles } from "./musicDownloadFiles";

export type AdminMusicTrack = { id?: string; trackNo: string; title: string; duration: string; promoVideoUrl: string; musicVideoUrl: string; coverUrl: string; audioUrl: string; fileUrl: string; downloadFiles: MusicDownloadFiles; isrc: string; price: string; sellIndividually: boolean };
export type AdminMusicDraft = {
  editingId: string | null; copyingTitle: string | null;
  title: string; artist: string; price: string; coverUrl: string; stock: string;
  type: "DIGITAL" | "PHYSICAL"; musicType: "album" | "ep" | "mixtape" | "single" | "compilation";
  genre: string; upc: string; tuneCode: string; releaseDate: string; catalogNo: string;
  description: string; albumZipUrl: string; releaseDownloads: MusicDownloadFiles; tracks: AdminMusicTrack[];
};
export const ADMIN_MUSIC_DRAFT_KEY = "raf:admin-music-draft:v1";
const stringFields = ["title", "artist", "price", "coverUrl", "stock", "genre", "upc", "tuneCode", "releaseDate", "catalogNo", "description", "albumZipUrl"] as const;
const trackFields = ["trackNo", "title", "duration", "audioUrl", "fileUrl", "isrc", "price"] as const;
const isText = (value: unknown): value is string => typeof value === "string" && value.length <= 100000;
const optionalText = (value: unknown): value is string | null => value === null || isText(value);

export function readAdminMusicDraft(raw: string | null, now = Date.now()): AdminMusicDraft | null {
  if (!raw || raw.length > 1000000) return null;
  try {
    const parsed = JSON.parse(raw);
    if (parsed.version !== 1 || !Number.isFinite(parsed.savedAt) || parsed.savedAt > now + 60000 || now - parsed.savedAt > 86400000) return null;
    const draft = parsed.draft;
    if (!draft || !optionalText(draft.editingId) || !optionalText(draft.copyingTitle) || !stringFields.every(key => isText(draft[key])) || !["DIGITAL", "PHYSICAL"].includes(draft.type) || !["album", "ep", "mixtape", "single", "compilation"].includes(draft.musicType)) return null;
    if (!Array.isArray(draft.tracks) || draft.tracks.length > 500) return null;
    const tracks: AdminMusicTrack[] = draft.tracks.map((track: any) => {
      if (!track || !trackFields.every(key => isText(track[key])) || typeof track.sellIndividually !== "boolean" || (track.id !== undefined && !isText(track.id))) throw new Error("Invalid track draft");
      return { ...(track.id ? { id: track.id } : {}), ...Object.fromEntries(trackFields.map(key => [key, track[key]])), promoVideoUrl: typeof track.promoVideoUrl === "string" ? track.promoVideoUrl : "", musicVideoUrl: typeof track.musicVideoUrl === "string" ? track.musicVideoUrl : "", coverUrl: typeof track.coverUrl === "string" ? track.coverUrl : "", sellIndividually: track.sellIndividually, downloadFiles: musicDownloadFilesInput(track.downloadFiles, "track") } as AdminMusicTrack;
    });
    return { ...Object.fromEntries(stringFields.map(key => [key, draft[key]])), editingId: draft.editingId, copyingTitle: draft.copyingTitle, type: draft.type, musicType: draft.musicType, releaseDownloads: musicDownloadFilesInput(draft.releaseDownloads, "release"), tracks } as AdminMusicDraft;
  } catch { return null; }
}

export function storeAdminMusicDraft(storage: Pick<Storage, "setItem">, draft: AdminMusicDraft, now = Date.now()) {
  try { storage.setItem(ADMIN_MUSIC_DRAFT_KEY, JSON.stringify({ version: 1, savedAt: now, draft })); return true; }
  catch { return false; }
}
