"use client";
import { useId } from "react";
import type { PreferredMusicFormat } from "@/lib/musicPresentation";
export default function MusicFormatPreference({ value, onChange, zip = false }: { value: PreferredMusicFormat; onChange: (value: PreferredMusicFormat) => void; zip?: boolean }) {
  const id = useId();
  return <fieldset className="space-y-3"><legend className="text-sm font-semibold text-zinc-300">Preferred download format</legend><div className="flex gap-3">{(["mp3", "wav"] as const).map(format => <label key={format} className={`flex min-h-12 flex-1 cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-base font-bold ${value === format ? "border-emerald-300 bg-emerald-300/10 text-emerald-100" : "border-white/20 text-zinc-300 hover:border-white/40"}`}><input type="radio" name={id} value={format} checked={value === format} onChange={() => onChange(format)} className="accent-emerald-300" />{format.toUpperCase()}{zip ? " ZIP" : ""}</label>)}</div><p className="text-sm leading-6 text-zinc-400">One purchase includes both available formats. Sign in to the same account to download again or choose the other format.</p></fieldset>;
}
