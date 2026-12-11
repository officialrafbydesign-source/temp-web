"use client";
import { clothingColourCode, isHipHopBrand, type ClothingSkuConfig } from "@/lib/clothingSku";
export default function ClothingSkuControls({ brand, range, config, setConfig, colours, preview, error, manualSku, setManualSku }: { brand: string; range: string; config: ClothingSkuConfig; setConfig: React.Dispatch<React.SetStateAction<ClothingSkuConfig>>; colours: string[]; preview: string; error: string; manualSku: string; setManualSku: (value: string) => void }) {
  return <section className="md:col-span-2 space-y-4 rounded-lg border border-zinc-200 bg-zinc-50 p-4" aria-labelledby="sku-rules-heading">
    <h2 id="sku-rules-heading" className="text-lg font-bold">Product SKUs</h2>
    <label className="flex items-center gap-3 text-sm font-bold"><input type="checkbox" checked={config.enabled} disabled={!isHipHopBrand(brand)} onChange={e => setConfig(current => ({ ...current, enabled: e.target.checked }))} />Generate HipHop100 SKUs automatically</label>
    {config.enabled && <>
      <p className="text-sm text-zinc-600">HH is automatic. Count the colours in the printed design, not the number of garment colour options. Existing manual SKUs change only when you enable this option and save.</p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-sm font-semibold">Range abbreviation<input aria-label="Range abbreviation" value={config.rangeCode} maxLength={12} onChange={e => setConfig(current => ({ ...current, rangeCode: e.target.value.toUpperCase() }))} className="mt-1 block w-full rounded border p-2" /></label>
        <label className="text-sm font-semibold">Colours in design<select aria-label="Colours in design" value={config.designColours ?? ""} onChange={e => setConfig(current => ({ ...current, designColours: e.target.value ? Number(e.target.value) : null }))} className="mt-1 block w-full rounded border p-2"><option value="">Choose colour count</option>{Array.from({ length: range === "keepit100" ? 2 : 12 }, (_, i) => i + 1).map(number => <option key={number} value={number}>{number} colour{number === 1 ? "" : "s"} ({number}C)</option>)}</select></label>
        <label className="text-sm font-semibold">Product type abbreviation<input aria-label="Product type abbreviation" value={config.typeCode} maxLength={12} onChange={e => setConfig(current => ({ ...current, typeCode: e.target.value.toUpperCase() }))} className="mt-1 block w-full rounded border p-2" /></label>
        <label className="text-sm font-semibold">Design code (optional)<input aria-label="Design code" value={config.designCode} maxLength={12} onChange={e => setConfig(current => ({ ...current, designCode: e.target.value.toUpperCase() }))} placeholder="For another design with the same code" className="mt-1 block w-full rounded border p-2" /></label>
      </div>
      <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={config.sizeSuffix} onChange={e => setConfig(current => ({ ...current, sizeSuffix: e.target.checked }))} />Add size to sized variants; omit it for One Size items</label>
      <div className="flex flex-wrap gap-3">{colours.map(colour => {
        const key = colour.trim().toLowerCase().replace(/\s+/g, " ");
        return <label key={colour} className="text-sm font-semibold">{colour} abbreviation<input aria-label={`${colour} abbreviation`} value={config.colourCodes[key] ?? clothingColourCode(colour)} maxLength={12} onChange={e => setConfig(current => ({ ...current, colourCodes: { ...current.colourCodes, [key]: e.target.value.toUpperCase() } }))} className="mt-1 block w-32 rounded border p-2" /></label>;
      })}</div>
      {error && <p className="text-sm text-amber-800">{error}</p>}
    </>}
    <label className="block text-sm font-semibold">Main SKU<input aria-label="Main SKU" className="mt-1 block w-full rounded border p-2 font-mono font-normal" value={config.enabled ? preview : manualSku} readOnly={config.enabled} onChange={e => setManualSku(e.target.value)} /></label>
    {config.enabled && <p className="text-sm text-zinc-600">Example: HH-KIH-2C-H-NA for a one-size navy hat. Several options use a shared main code and their own variant codes below. Different products cannot use the same SKU; add a design code when needed.</p>}
  </section>;
}
