"use client";
import { useState } from "react";
import { clothingTypeCodes } from "@/lib/clothingSku";

const types = [
  ["tshirt", "T-shirt"], ["jumper", "Jumper / sweatshirt"], ["hoodie", "Hoodie"],
  ["cap", "Cap / beanie / hat"], ["sticker", "Sticker"], ["keyring", "Keyring"],
  ["canvas", "Canvas"], ["poster", "Poster"], ["magnet", "Magnet"], ["accessory", "Accessories"],
] as const;

export default function ClothingTypeAbbreviation({ value, onChange, savedCodes = [], legacy = false }: {
  value: string; onChange: (value: string) => void; savedCodes?: string[]; legacy?: boolean;
}) {
  const [adding, setAdding] = useState(false), [draft, setDraft] = useState(""), [error, setError] = useState(""), [added, setAdded] = useState<string[]>([]);
  const defaults = legacy
    ? [{ code: "T", name: "T-shirt" }, { code: "J", name: "Jumper / sweatshirt" }, { code: "HD", name: "Hoodie (previous rules)" }, { code: "H", name: "Hat / beanie (previous rules)" }, { code: "CAP", name: "Cap (previous rules)" }, ...types.slice(4).map(([key, name]) => ({ code: clothingTypeCodes[key], name }))]
    : types.map(([key, name]) => ({ code: clothingTypeCodes[key], name }));
  const existing = new Set(defaults.map(type => type.code));
  const extras = [...new Set([...savedCodes, ...added, value].map(code => code.trim().toUpperCase()).filter(code => /^[A-Z0-9]{1,12}$/.test(code) && !existing.has(code)))].sort();
  function add() {
    const code = draft.trim().toUpperCase();
    if (!/^[A-Z0-9]{1,12}$/.test(code)) { setError("Use 1–12 letters or numbers for the new abbreviation, without spaces or hyphens."); return; }
    setAdded(current => [...new Set([...current, code])]); onChange(code); setAdding(false); setDraft(""); setError("");
  }
  function cancel() { setAdding(false); setDraft(""); setError(""); }
  return <div className="min-w-0 space-y-2">
    <label className="block text-sm font-semibold">Product type abbreviation<select aria-label="Product type abbreviation" value={value} onChange={event => {
      if (event.target.value === "__add__") { setAdding(true); setDraft(""); setError(""); }
      else { onChange(event.target.value); cancel(); }
    }} className="mt-1 block w-full rounded border p-2">
      <option value="">Choose a product type</option>
      {defaults.map(type => <option key={type.code} value={type.code}>{type.code} — {type.name}</option>)}
      {extras.map(code => <option key={code} value={code}>{code} — Custom abbreviation</option>)}
      {value && !/^[A-Z0-9]{1,12}$/.test(value) && <option value={value}>{value} — Check this saved abbreviation</option>}
      <option value="__add__">+ Add new abbreviation…</option>
    </select></label>
    {adding && <div className="space-y-2 rounded border border-zinc-300 bg-white p-3">
      <label className="block text-sm font-semibold">New product type abbreviation<input aria-label="New product type abbreviation" autoFocus maxLength={12} value={draft} onChange={event => { setDraft(event.target.value.toUpperCase()); setError(""); }} onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); add(); } if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); cancel(); } }} placeholder="e.g. BAG" className="mt-1 block w-full rounded border p-2" /></label>
      {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
      <div className="flex flex-wrap gap-2"><button type="button" onClick={add} className="rounded bg-blue-700 px-3 py-2 text-sm font-bold text-white">Add abbreviation</button><button type="button" onClick={cancel} className="rounded border px-3 py-2 text-sm font-bold">Cancel abbreviation</button></div>
      <p className="text-xs text-zinc-600">Save the clothing item to retain this code for reuse in the catalogue.</p>
    </div>}
  </div>;
}
