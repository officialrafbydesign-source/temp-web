"use client";
import ClothingImageUpload from "../components/ClothingImageUpload";
import { appendClothingImageUrls, removeClothingImageUrl, moveClothingImageUrl } from "@/lib/clothingImageUpload";
import { clothingRanges, normaliseClothingRange } from "@/lib/clothingRanges";
import ClothingSkuControls from "../components/ClothingSkuControls";
import { clothingRangeCodes, clothingTypeCodes, previewClothingSkus, copiedClothingSkuConfig, isHipHopBrand, newClothingSkuConfig, parseClothingSkuConfig, type ClothingSkuConfig } from "@/lib/clothingSku";

import CatalogueActions from "../components/CatalogueActions";
import CatalogueTagsInput from "../components/CatalogueTagsInput";
import { defaultDepositPence } from "@/lib/clothingPreorderPricing";
import { normaliseTags } from "@/lib/catalogueTags";
import { clothingPreorderAudience, setClothingPreorderAudience, type ClothingPreorderAudience } from "@/lib/clothingPreorders";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import AdminLayout from "../components/AdminLayout";
import { copyColourVariants, duplicateVariant, hasDuplicateVariants } from "@/lib/catalogueDuplication";

type Variant = {
  size: string;
  color: string;
  stock: string;
  sku: string;
};

type Product = {
  isPublished?: boolean;
  id: string;
  name: string;
  brand?: string | null;
  range?: string | null;
  category?: string | null;
  description?: string | null;
  deliveryInformation?: string | null;
  preorderDepositPence?: number | null;
  price: number;
  salePrice?: number | null;
  imageUrls: string[];
  sku?: string | null;
  skuConfig?: ClothingSkuConfig | null;
  tags: string[];

  variants: {
    id: string;
    size: string;
    color: string;
    stock: number;
    sku?: string | null;
  }[];
};

const CLOTHING_RANGES = clothingRanges.map(range => ({ value: range.slug, label: range.name === "Other" ? "Other" : `${range.name} Range` }));

const emptyVariant = (): Variant => ({
  size: "",
  color: "",
  stock: "",
  sku: "",
});

function getRangeLabel(value?: string | null) {
  if (!value) return "Unassigned";

  return (
    CLOTHING_RANGES.find((range) => range.value === normaliseClothingRange(value))
      ?.label || value
  );
}

export default function ProductsAdminPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [message, setMessage] = useState("");

  const [editingId, setEditingId] =
    useState<string | null>(null);

  const [copyingName, setCopyingName] = useState<string | null>(null);
  const [sourceColour, setSourceColour] = useState("");
  const [targetColour, setTargetColour] = useState("");

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  const [viewMode, setViewMode] =
    useState<"table" | "cards">("table");

  const [name, setName] = useState("");
  const [brand, setBrand] = useState("HipHop100");
  const [range, setRange] = useState("originals");
  const [category, setCategory] = useState("T-Shirt");
  const [description, setDescription] = useState("");
  const [customDeposit, setCustomDeposit] = useState("");
  const [deliveryInformation, setDeliveryInformation] = useState("");

  const [price, setPrice] = useState("");

  const [imageUrls, setImageUrls] = useState("");
  const [imagesUploading, setImagesUploading] = useState(false);
  const [imageUploadKey, setImageUploadKey] = useState(0);

  const [sku, setSku] = useState("");
  const [skuConfig, setSkuConfig] = useState<ClothingSkuConfig>(() => newClothingSkuConfig());
  const [tags, setTags] = useState<string[]>([]);
  const [publishAfterSave, setPublishAfterSave] = useState(true);
  const [tagDrafts, setTagDrafts] = useState<Record<string, string[]>>({});
  const [savingTags, setSavingTags] = useState<string[]>([]);
  const clothingTags = normaliseTags(products.flatMap((product) => product.tags || []));

  const [variants, setVariants] = useState<Variant[]>([
    {
      size: "S",
      color: "",
      stock: "",
      sku: "",
    },
    {
      size: "M",
      color: "",
      stock: "",
      sku: "",
    },
    {
      size: "L",
      color: "",
      stock: "",
      sku: "",
    },
    {
      size: "XL",
      color: "",
      stock: "",
      sku: "",
    },
    {
      size: "XXL",
      color: "",
      stock: "",
      sku: "",
    },
  ]);

  const resetBaseline = useRef(true);
  const [cleanSnapshot, setCleanSnapshot] = useState("");
  const [copyIsUnsaved, setCopyIsUnsaved] = useState(false);
  const snapshot = JSON.stringify({ editingId, name, brand, range, category, description, customDeposit, deliveryInformation, price, imageUrls, sku, skuConfig, tags, publishAfterSave, variants });
  useLayoutEffect(() => {
    if (resetBaseline.current) { resetBaseline.current = false; setCleanSnapshot(snapshot); }
  }, [snapshot]);
  const formDirty = copyIsUnsaved || (Boolean(cleanSnapshot) && snapshot !== cleanSnapshot);
  const hasUnsavedChanges = formDirty || imagesUploading || Object.keys(tagDrafts).length > 0;
  const canDiscardForm = () => !formDirty || window.confirm("Discard the unsaved clothing details in this form?");

  const isPreorder = Boolean(clothingPreorderAudience(tags));
  const generatedSkus = useMemo(() => skuConfig.enabled
    ? previewClothingSkus(brand,skuConfig,range,variants)
    : {base:"",main:"",rows:variants.map(()=>({sku:"",error:""})),result:null,error:""},[brand,range,skuConfig,variants]);

  async function loadProducts() {
    try {
      setLoading(true);

      const res = await fetch("/api/admin/clothing");

      if (!res.ok) {
        throw new Error(
          "Failed to load clothing catalogue"
        );
      }

      const rawData = await res.json();

      let list: Product[] = [];

      if (Array.isArray(rawData)) {
        list = rawData;
      } else if (Array.isArray(rawData.products)) {
        list = rawData.products;
      } else if (Array.isArray(rawData.clothing)) {
        list = rawData.clothing;
      } else if (Array.isArray(rawData.data)) {
        list = rawData.data;
      } else if (Array.isArray(rawData.items)) {
        list = rawData.items;
      }

      setProducts(list);
    } catch (err) {
      console.error(
        "Failed to fetch clothing items:",
        err
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProducts();
  }, []);

  const filteredProducts = products.filter(
    (product) => {
      const q = search.toLowerCase();

      if (!q) return true;

      return (
        product.name?.toLowerCase().includes(q) ||
        product.brand?.toLowerCase().includes(q) ||
        product.range?.toLowerCase().includes(q) ||
        getRangeLabel(product.range)
          .toLowerCase()
          .includes(q) ||
        product.category
          ?.toLowerCase()
          .includes(q) ||
        product.sku?.toLowerCase().includes(q) ||
        product.tags
          ?.join(" ")
          .toLowerCase()
          .includes(q)
      );
    }
  );

  function resetForm(force = false) {
    if (imagesUploading) { setMessage("Finish the clothing image upload before changing products."); return; }
    setImageUploadKey(current => current + 1);
    setEditingId(null);
    setCopyingName(null);
    if (!force && !canDiscardForm()) return;
    resetBaseline.current = true; setCopyIsUnsaved(false);
    setSourceColour("");
    setTargetColour("");

    setName("");
    setBrand("HipHop100");
    setRange("originals");
    setCategory("T-Shirt");
    setDescription("");
    setDeliveryInformation("");
    setCustomDeposit("");

    setPrice("");

    setImageUrls("");

    setSku("");
    setSkuConfig(newClothingSkuConfig());
    setTags([]);
    setPublishAfterSave(true);

    setVariants([
      {
        size: "S",
        color: "",
        stock: "",
        sku: "",
      },
      {
        size: "M",
        color: "",
        stock: "",
        sku: "",
      },
      {
        size: "L",
        color: "",
        stock: "",
        sku: "",
      },
      {
        size: "XL",
        color: "",
        stock: "",
        sku: "",
      },
      {
        size: "XXL",
        color: "",
        stock: "",
        sku: "",
      },
    ]);
  }

  function handleSearchSubmit(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    setSearch(searchInput.trim());
  }

  function clearSearch() {
    setSearch("");
    setSearchInput("");
  }

  function updateVariant(
    index: number,
    field: keyof Variant,
    value: string
  ) {
    setVariants((prev) =>
      prev.map((variant, i) =>
        i === index
          ? {
              ...variant,
              [field]: value,
            }
          : variant
      )
    );
  }

  function addVariant() {
    setVariants((prev) => [
      ...prev,
      emptyVariant(),
    ]);
  }

  function handleDuplicateVariant(index: number) {
    setVariants((current) => [...current, duplicateVariant(current[index])]);
    setMessage("Variant copied. Change its size or colour before saving. Automatic SKUs update with your options; stock is required only for ordinary items.");
  }

  function handleCopyColour() {
    if (!targetColour.trim()) {
      setMessage("Enter the new colour before copying its sizes.");
      return;
    }
    const copies = copyColourVariants(variants, selectedSourceColour, targetColour);
    if (!copies.length) {
      setMessage("No new sizes to copy. Choose a different colour or add a source size first.");
      return;
    }
    setVariants((current) => [...current, ...copies]);
    setTargetColour("");
    setMessage(`${copies.length} size(s) copied to ${targetColour.trim()}. Review the options and save. Pre-orders do not need stock; automatic SKUs update with the colour.`);
  }

  function handleDuplicate(product: Product) {
    if (imagesUploading) { setMessage("Finish the clothing image upload before changing products."); return; }
    if (!canDiscardForm()) return;
    handleEdit(product, true);
    setCopyIsUnsaved(true);
    setSkuConfig(copiedClothingSkuConfig(product.brand || "HipHop100",normaliseClothingRange(product.range) || "originals",product.category || "T-Shirt",product.skuConfig,clothingPreorderAudience(product.tags)==="kids"));
    setEditingId(null);
    setCopyingName(product.name);
    setName(`${product.name} (copy)`);
    if (clothingPreorderAudience(product.tags)) setPublishAfterSave(false);
    setSku("");
    setVariants(product.variants.length
      ? product.variants.map((variant) => duplicateVariant({
          size: variant.size, color: variant.color, stock: String(variant.stock), sku: variant.sku || "",
        }))
      : [emptyVariant()]);
    setMessage("Clothing copied into the form. Review details and use a different design code if the automatic SKU is already taken; pre-orders do not need stock.");
  }

  function removeVariant(index: number) {
    setVariants((prev) =>
      prev.filter((_, i) => i !== index)
    );
  }

  function handleEdit(product: Product, skipPrompt = false) {
    if (imagesUploading) { setMessage("Finish the clothing image upload before changing products."); return; }
    if (!skipPrompt && !canDiscardForm()) return;
    resetBaseline.current = true; setCopyIsUnsaved(false);
    setImageUploadKey(current => current + 1);
    setEditingId(product.id);
    setCopyingName(null);
    setSourceColour("");
    setTargetColour("");

    setName(product.name || "");

    setBrand(
      product.brand || "HipHop100"
    );

    setRange(
      normaliseClothingRange(product.range) || "originals"
    );

    setCategory(
      product.category || (product.range === "accessories-merch" ? "Accessory" : "T-Shirt")
    );

    setDescription(
      product.description || ""
    );
    setDeliveryInformation(product.deliveryInformation || "");
    setCustomDeposit(product.preorderDepositPence ? String(product.preorderDepositPence / 100) : "");

    setPrice(
      String(product.salePrice ?? product.price ?? "")
    );

    setImageUrls(
      product.imageUrls?.join(", ") || ""
    );

    setSku(product.sku || "");
    try { setSkuConfig(parseClothingSkuConfig(product.skuConfig) || { ...newClothingSkuConfig(normaliseClothingRange(product.range) || "originals", product.category || (product.range === "accessories-merch" ? "Accessory" : "T-Shirt")), enabled: false }); }
    catch { setSkuConfig({ ...newClothingSkuConfig(normaliseClothingRange(product.range) || "originals", product.category || (product.range === "accessories-merch" ? "Accessory" : "T-Shirt")), enabled: false }); }

    setTags([...(tagDrafts[product.id] ?? product.tags ?? [])]);
    setPublishAfterSave(product.isPublished !== false);

    setVariants(
      product.variants?.length
        ? product.variants.map((v) => ({
            size: v.size || "",
            color: v.color || "",
            stock: String(v.stock ?? ""),
            sku: v.sku || "",
          }))
        : [emptyVariant()]
    );

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  async function handleDelete(id: string) {
    if (imagesUploading) { setMessage("Finish the clothing image upload before changing products."); return; }
    const confirmed = confirm(
      "Delete this clothing item?"
    );

    if (!confirmed) return;

    try {
      const res = await fetch(
        `/api/admin/clothing?id=${id}`,
        {
          method: "DELETE",
        }
      );

      if (!res.ok) {
        throw new Error("Delete failed");
      }

      setProducts((prev) =>
        prev.filter((p) => p.id !== id)
      );

      if (editingId === id) {
        resetForm();
      }
    } catch (err) {
      console.error(err);

      alert(
        "Failed to delete product."
      );
    }
  }

  async function handleSubmit(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();
    if (imagesUploading) { setMessage("Wait for the clothing images to finish uploading before saving."); return; }

    if (skuConfig.enabled && range === "keepit100" && skuConfig.designColours !== null && ![1, 2].includes(skuConfig.designColours)) { setMessage("#KeepIt100: choose 1C, 2C or omit the design colour count."); return; }
    if (skuConfig.enabled && generatedSkus.error) { setMessage(generatedSkus.error); return; }

    if (hasDuplicateVariants(variants)) {
      setMessage("Each size and colour combination must be unique. Edit or remove the repeated variant before saving.");
      return;
    }

    setSubmitting(true);
    setMessage("");

    try {
      const res = await fetch(
        "/api/admin/clothing",
        {
          method: editingId
            ? "PUT"
            : "POST",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify({
            id: editingId,
            name,
            brand,
            range,
            category,
            description,
            deliveryInformation,
            preorderDepositPence: customDeposit.trim() ? Math.round(Number(customDeposit) * 100) : null,
            price: Number(price),

            // One selling price; retire any older sale-price override on product save.
            salePrice: null,

            imageUrls,
            sku: skuConfig.enabled ? generatedSkus.result?.sku : sku,
            skuConfig,
            tags: normaliseTags(tags, clothingTags),
            isPublished: publishAfterSave,
            variants: skuConfig.enabled ? generatedSkus.result?.variants : variants,
          }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data.error || "Save failed"
        );
      }

      if (editingId) {
        setTagDrafts((drafts) => {
          const next = { ...drafts };
          delete next[editingId];
          return next;
        });
      }

      if (editingId) {
        setProducts((prev) =>
          prev.map((p) =>
            p.id === editingId
              ? data
              : p
          )
        );

        setMessage(
          "✅ Clothing item updated."
        );
      } else {
        setProducts((prev) => [
          data,
          ...prev,
        ]);

        setMessage(
          "✅ Clothing item added."
        );
      }

      resetForm(true);
    } catch (err: any) {
      console.error(err);

      setMessage(
        `❌ ${
          err?.message ||
          "Failed to save clothing."
        }`
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function saveClothingTags(product: Product) {
    if (submitting || savingTags.includes(product.id) || editingId === product.id) return;
    const nextTags = tagDrafts[product.id];
    if (!nextTags) return;
    setSavingTags((ids) => [...ids, product.id]);
    setMessage("");
    try {
      const response = await fetch("/api/admin/clothing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: product.id, tags: normaliseTags(nextTags, clothingTags) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to save clothing tags");
      setProducts((items) => items.map((item) => item.id === product.id ? { ...item, tags: data.tags } : item));
      setTagDrafts((drafts) => {
        const next = { ...drafts };
        delete next[product.id];
        return next;
      });
      setMessage(`Tags updated for ${product.name}.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to save clothing tags");
    } finally {
      setSavingTags((ids) => ids.filter((id) => id !== product.id));
    }
  }

  function renderProductTags(product: Product) {
    const saving = savingTags.includes(product.id);
    const editing = editingId === product.id;
    return (
      <div className="min-w-[220px] space-y-2">
        <CatalogueTagsInput
          label={`Tags for ${product.name}`}
          value={tagDrafts[product.id] ?? product.tags ?? []}
          onChange={(nextTags) => setTagDrafts((drafts) => ({ ...drafts, [product.id]: nextTags }))}
          existingTags={clothingTags}
          disabled={submitting || saving || editing}
          disabledHelp={editing ? "Use Clothing tags in the edit form above." : "Saving changes…"}
        />
        <button
          type="button"
          onClick={() => saveClothingTags(product)}
          disabled={submitting || saving || editing || !(product.id in tagDrafts)}
          className="rounded bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-40"
        >{saving ? "Saving tags…" : "Save tags"}</button>
      </div>
    );
  }

  const variantColours = Array.from(new Set(variants.map((variant) => variant.color.trim())));
  const selectedSourceColour = variantColours.includes(sourceColour)
    ? sourceColour : variantColours[0] || "";

  const imageList = imageUrls
    .split(",")
    .map((url) => url.trim())
    .filter(Boolean);

  return (
    <AdminLayout active="clothing" unsavedChanges={hasUnsavedChanges}>
      <div className="space-y-8 text-black">
        <h1 className="text-3xl font-bold">
          👕 Clothing Admin
        </h1>

        {message && (
          <div className="rounded border border-zinc-300 bg-zinc-100 p-3 font-semibold">
            {message}
          </div>
        )}

        {/* ADD / EDIT FORM */}
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white border border-zinc-200 p-6 rounded-lg shadow"
        >
          <h2 className="md:col-span-2 text-xl font-bold">
            {editingId
              ? "Edit Clothing Item"
              : copyingName ? "Duplicate Clothing Item" : "Add Clothing Item"}
          </h2>

          <input
            className="border p-2 rounded"
            placeholder="Product Name"
            value={name}
            onChange={(e) =>
              setName(e.target.value)
            }
            required
          />

          <input
            className="border p-2 rounded"
            placeholder="Brand"
            value={brand}
            onChange={(e) =>
              { setBrand(e.target.value); if (!isHipHopBrand(e.target.value)) setSkuConfig(current => ({ ...current, enabled: false })); }
            }
          />

          {/* RANGE */}
          <div className="space-y-1">
            <label className="text-sm font-semibold">
              Clothing Range
            </label>

            <select
              className="border p-2 rounded w-full"
              value={range}
              onChange={(e) =>
                { setRange(e.target.value); setSkuConfig(current => ({ ...current, rangeCode: clothingRangeCodes[e.target.value] || "", element: undefined })); }
              }
            >
              {CLOTHING_RANGES.map(
                (rangeOption) => (
                  <option
                    key={
                      rangeOption.value
                    }
                    value={
                      rangeOption.value
                    }
                  >
                    {
                      rangeOption.label
                    }
                  </option>
                )
              )}
            </select>
          </div>

          {/* CATEGORY */}
          <div className="space-y-1">
            <label className="text-sm font-semibold">
              Product Category
            </label>

            <select
              className="border p-2 rounded w-full"
              value={category}
              onChange={(e) =>
                { setCategory(e.target.value); setSkuConfig(current => ({ ...current, typeCode: clothingTypeCodes[e.target.value.toLowerCase().replace(/[^a-z]/g, "")] || "" })); }
              }
            >
              <option value="T-Shirt">
                T-Shirt
              </option>

              <option value="Jumper">Jumper</option>
              <option value="Hoodie">
                Hoodie
              </option>

              <option value="Jumper">
                Jumper
              </option>

              <option value="Hat">
                Hat
              </option>

              <option value="Cap">
                Cap
              </option>

              <option value="Beanie">
                Beanie
              </option>

              <option value="Sticker">
                Sticker
              </option>

              <option value="Keyring">
                Keyring
              </option>

              <option value="Canvas">
                Canvas
              </option>

              <option value="Poster">
                Poster
              </option>

              <option value="Magnet">
                Magnet
              </option>

              <option value="Accessory">
                Accessories
              </option>

              <option value="Other">
                Other
              </option>
            </select>
          </div>

          <label className="flex flex-col gap-1 text-sm font-semibold">
            Price (£)
            <input
              className="border p-2 rounded font-normal"
              type="number"
              min="0"
              step="0.01"
              placeholder="Price (£)"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              required
            />
          </label>

          <ClothingSkuControls brand={brand} range={range} category={category} savedTypeCodes={products.flatMap(product => { const settings = product.skuConfig as Record<string, unknown> | null; return settings && typeof settings.typeCode === "string" ? [settings.typeCode] : []; })} config={skuConfig} setConfig={setSkuConfig} colours={[...new Set(variants.map(row => row.color.trim()).filter(Boolean))]} preview={generatedSkus.main} error={generatedSkus.error} manualSku={sku} setManualSku={setSku} />

          <ClothingImageUpload key={`${editingId || "new"}:${imageUploadKey}`} disabled={submitting} onBusyChange={setImagesUploading} onUploaded={url => setImageUrls(current => appendClothingImageUrls(current, [url]))} />

          <input
            className="border p-2 rounded md:col-span-2"
            placeholder="Cloudinary Image URLs (comma-separated)"
            value={imageUrls}
            onChange={(e) =>
              setImageUrls(
                e.target.value
              )
            }
          />

          {imageList.length > 0 && (
            <div className="md:col-span-2">
              <p className="font-semibold mb-2">
                Photo order — first photo is the cover. Save the item after changes.
              </p>

              <div className="flex flex-wrap gap-3">
                {imageList.map(
                  (url, index) => (
                    <div key={`${url}:${index}`} className="w-32 space-y-2">
                    <img
                      src={url}
                      alt={`Product photo ${index + 1}`}
                      className="w-32 aspect-square object-cover rounded border"
                    />
                    <div className="flex flex-wrap gap-1">
                      <button type="button" aria-label={`Move photo ${index + 1} left`} disabled={submitting || imagesUploading || index === 0} onClick={() => setImageUrls(current => moveClothingImageUrl(current,index,index-1))} className="rounded border px-2 py-2 text-sm font-bold disabled:opacity-30">←</button>
                      <button type="button" aria-label={`Move photo ${index + 1} right`} disabled={submitting || imagesUploading || index === imageList.length - 1} onClick={() => setImageUrls(current => moveClothingImageUrl(current,index,index+1))} className="rounded border px-2 py-2 text-sm font-bold disabled:opacity-30">→</button>
                      <button type="button" aria-label={`Make photo ${index + 1} cover`} disabled={submitting || imagesUploading || index === 0} onClick={() => setImageUrls(current => moveClothingImageUrl(current,index,0))} className="rounded border px-2 py-2 text-xs font-bold disabled:opacity-30">Make cover</button>
                    </div>
                    <button type="button" aria-label={`Remove photo ${index + 1}`} disabled={submitting || imagesUploading} onClick={() => setImageUrls(current => removeClothingImageUrl(current, index))} className="w-full rounded border border-red-300 px-2 py-2 text-sm font-bold text-red-800 disabled:opacity-40">Remove photo</button>
                    {index === 0 && <p className="text-xs text-zinc-600">Cover image</p>}
                    </div>
                  )
                )}
              </div>
            </div>
          )}

          <div className="md:col-span-2 rounded-lg border border-zinc-200 bg-zinc-50 p-4 space-y-3">
            <label className="flex items-center gap-3 text-sm font-bold"><input type="checkbox" aria-label="This is a pre-order item" checked={Boolean(clothingPreorderAudience(tags))} disabled={submitting} onChange={e => { setTags(current => setClothingPreorderAudience(current, e.target.checked ? "adults" : "")); if (e.target.checked && !editingId) setPublishAfterSave(false); }} className="h-5 w-5" />This is a pre-order item</label>
            {clothingPreorderAudience(tags) && <label className="block text-sm font-bold">Pre-order collection<select aria-label="Pre-order collection" value={clothingPreorderAudience(tags) || "adults"} disabled={submitting} onChange={e => setTags(current => setClothingPreorderAudience(current, e.target.value as ClothingPreorderAudience))} className="mt-2 block w-full rounded border bg-white p-2.5"><option value="adults">Adults</option><option value="kids">Kids</option><option value="accessories">Accessories</option></select></label>}
            <label className="flex items-center gap-3 text-sm font-semibold"><input type="checkbox" checked={publishAfterSave} onChange={e => setPublishAfterSave(e.target.checked)} disabled={submitting} className="h-5 w-5" />Show this item in the shop after saving</label>
            {clothingPreorderAudience(tags) && <label className="block space-y-2 text-sm font-bold">Deposit per item (£){defaultDepositPence(category) !== null ? <p className="font-normal">£{((defaultDepositPence(category) || 0) / 100).toFixed(2)} — fixed for this item type</p> : <><input type="number" min="0.50" max="1000" step="0.01" value={customDeposit} onChange={e => setCustomDeposit(e.target.value)} className="block w-full rounded border bg-white p-3 font-normal" placeholder="Leave blank to keep deposit checkout closed" /><span className="block font-normal text-zinc-600">Required for accessories and other types before deposits open. Must be less than the full item price.</span></>}</label>}
            <label className="block space-y-2 text-sm font-bold">Delivery information<textarea aria-label="Delivery information" rows={4} maxLength={4000} value={deliveryInformation} onChange={e => setDeliveryInformation(e.target.value)} className="block w-full rounded border bg-white p-3 font-normal" placeholder="Delivery options, expected dispatch window and any collection information." /><span className="block font-normal text-zinc-600">Shown at the bottom of this product page. Enter confirmed information only.</span></label>
            <p className="text-sm leading-6 text-zinc-600">All pre-order collections appear on one page. New pre-order items start hidden. Deposits: T-shirts £5, jumpers £8, hoodies £10 per item. Other types need an amount below. The remaining balance and normal delivery are paid before dispatch, through a payment link you open in Clothing pre-orders. Confirm delivery text before taking deposits. Pre-order items do not require a stock count or reserve ordinary stock. Keep the sizes and colours of open pre-orders unchanged. Ordinary items still use stock counts.</p>
          </div>

          <CatalogueTagsInput
            className="md:col-span-2"
            label="Clothing tags"
            value={tags}
            onChange={setTags}
            existingTags={clothingTags}
            disabled={submitting}
          />

          <textarea
            className="border p-2 rounded md:col-span-2"
            placeholder="Product Description"
            rows={4}
            value={description}
            onChange={(e) =>
              setDescription(
                e.target.value
              )
            }
          />

          {/* VARIANTS */}
          <div className="md:col-span-2 border border-zinc-200 rounded p-4 space-y-3">
            <h2 className="font-bold text-lg">
              {isPreorder ? "Pre-order sizes / colours" : "Variants / Stock"}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded border border-zinc-200 bg-zinc-50 p-3">
              <label className="text-sm font-semibold">
                Copy sizes from colour
                <select aria-label="Copy sizes from colour" value={selectedSourceColour} onChange={(e) => setSourceColour(e.target.value)} className="mt-1 w-full border p-2 rounded bg-white">
                  {variantColours.map((colour) => <option key={colour} value={colour}>{colour || "No colour set"}</option>)}
                </select>
              </label>
              <label className="text-sm font-semibold">
                New colour
                <input aria-label="New colour" value={targetColour} onChange={(e) => setTargetColour(e.target.value)} placeholder="e.g. Navy" className="mt-1 w-full border p-2 rounded" />
              </label>
              <button type="button" disabled={submitting} onClick={handleCopyColour} className="self-end bg-blue-600 text-white px-3 py-2 rounded disabled:opacity-50">Copy sizes to colour</button>
              <p className="sm:col-span-3 text-sm text-zinc-600">{isPreorder ? "Copies keep the new sizes and colours; no stock count is needed." : "Copies start with zero stock."} Automatic SKUs update with the new colour. Sizes already present are skipped.</p>
            </div>

            {skuConfig.enabled && <div className="space-y-1 rounded border border-blue-200 bg-blue-50 p-3 text-sm"><p className="font-bold">Shared SKU prefix: <span className="font-mono">{generatedSkus.base || "Choose the product SKU settings above"}</span></p><p>Enter each variant’s size and colour below. Its SKU is generated and locked, using the audience and colour abbreviations selected above. You do not need to type or copy the full code.</p></div>}
            {variants.map(
              (variant, index) => (
                <div
                  key={index}
                  className="grid grid-cols-1 md:grid-cols-5 gap-2 border-b pb-3"
                >
                  <input
                    className="border p-2 rounded"
                    placeholder="Size"
                    value={variant.size}
                    onChange={(e) =>
                      updateVariant(
                        index,
                        "size",
                        e.target.value
                      )
                    }
                  />

                  <input
                    className="border p-2 rounded"
                    placeholder="Colour"
                    value={
                      variant.color
                    }
                    onChange={(e) =>
                      updateVariant(
                        index,
                        "color",
                        e.target.value
                      )
                    }
                  />

                  {!isPreorder && (<input
                    className="border p-2 rounded"
                    type="number"
                    min="0"
                    placeholder="Stock"
                    value={
                      variant.stock
                    }
                    onChange={(e) =>
                      updateVariant(
                        index,
                        "stock",
                        e.target.value
                      )
                    }
                  />)}

                  <div className="min-w-0 space-y-1">
                  <input
                    className="w-full border p-2 rounded"
                    placeholder={skuConfig.enabled ? generatedSkus.base ? `${generatedSkus.base} — add size/colour` : "Choose SKU settings above" : "Variant SKU"}
                    aria-label={`Variant ${index + 1} SKU`}
                    value={skuConfig.enabled ? generatedSkus.rows[index]?.sku || "" : variant.sku}
                    readOnly={skuConfig.enabled}
                    onChange={(e) =>
                      updateVariant(
                        index,
                        "sku",
                        e.target.value
                      )
                    }
                  />

                  {skuConfig.enabled && generatedSkus.rows[index]?.error && <p role="status" className="text-sm text-amber-800">Variant {index + 1}: {generatedSkus.rows[index].error}</p>}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button type="button" disabled={submitting} onClick={() => handleDuplicateVariant(index)} className="bg-blue-600 text-white px-3 py-2 rounded disabled:opacity-50">Duplicate</button>
                  <button
                    type="button"
                    onClick={() =>
                      removeVariant(
                        index
                      )
                    }
                    className="bg-red-600 text-white px-3 py-2 rounded"
                  >
                    Remove
                  </button>
                  </div>
                </div>
              )
            )}

            <button
              type="button"
              onClick={addVariant}
              className="bg-zinc-800 text-white px-4 py-2 rounded"
            >
              Add Variant
            </button>
          </div>

          <button
            type="submit"
            disabled={submitting || imagesUploading || savingTags.length > 0}
            className="md:col-span-2 bg-green-600 text-white py-2 rounded hover:bg-green-700 disabled:opacity-50"
          >
            {submitting
              ? "Saving..."
              : editingId
              ? "Update Clothing"
              : "Save Clothing"}
          </button>

          {(editingId || copyingName) && (
            <button
              type="button"
              onClick={() => resetForm()}
              className="md:col-span-2 bg-zinc-600 text-white py-2 rounded hover:bg-zinc-700"
            >
              {copyingName ? "Cancel Copy" : "Cancel Edit"}
            </button>
          )}
        </form>

        {/* CATALOGUE CONTROLS */}
        <div className="bg-white border border-zinc-200 p-6 rounded-lg shadow space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">
              Clothing Catalogue
            </h2>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  setViewMode("table")
                }
                className={`px-4 py-2 rounded font-semibold ${
                  viewMode === "table"
                    ? "bg-green-600 text-white"
                    : "bg-zinc-200 text-black"
                }`}
              >
                Table
              </button>

              <button
                type="button"
                onClick={() =>
                  setViewMode("cards")
                }
                className={`px-4 py-2 rounded font-semibold ${
                  viewMode === "cards"
                    ? "bg-green-600 text-white"
                    : "bg-zinc-200 text-black"
                }`}
              >
                Cards
              </button>
            </div>
          </div>

          <form
            onSubmit={
              handleSearchSubmit
            }
            className="flex flex-wrap gap-3"
          >
            <input
              className="border p-2 rounded flex-1 min-w-[240px]"
              placeholder="Search clothing by name, range, brand, category, SKU, or tags"
              value={searchInput}
              onChange={(e) =>
                setSearchInput(
                  e.target.value
                )
              }
            />

            <button
              type="submit"
              className="bg-zinc-800 text-white px-4 py-2 rounded"
            >
              Search
            </button>

            <button
              type="button"
              onClick={clearSearch}
              className="bg-zinc-200 text-black px-4 py-2 rounded"
            >
              Clear
            </button>
          </form>

          <div className="flex flex-wrap gap-4 text-sm font-semibold">
            <p>
              Total Items:{" "}
              {products.length}
            </p>

            <p>
              Showing:{" "}
              {
                filteredProducts.length
              }
            </p>
          </div>
        </div>

        {loading && (
          <p>
            Loading clothing
            inventory...
          </p>
        )}

        {/* TABLE VIEW */}
        {!loading &&
          viewMode === "table" && (
            <div className="bg-white border border-zinc-200 rounded-lg shadow overflow-x-auto">
              <table className="min-w-[1200px] w-full text-sm">
                <thead className="bg-zinc-100 border-b">
                  <tr>
                    <th className="p-3 text-left">
                      Image
                    </th>

                    <th className="p-3 text-left">
                      Name
                    </th>

                    <th className="p-3 text-left">
                      Range
                    </th>

                    <th className="p-3 text-left">
                      Brand
                    </th>

                    <th className="p-3 text-left">
                      Category
                    </th>

                    <th className="p-3 text-left">
                      Price
                    </th>

                    <th className="p-3 text-left">
                      SKU
                    </th>

                    <th className="p-3 text-left">
                      Stock
                    </th>

                    <th className="p-3 text-left">
                      Tags
                    </th>

                    <th className="p-3 text-left">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {filteredProducts.map(
                    (product) => {
                      const totalStock =
                        product.variants?.reduce(
                          (
                            sum,
                            variant
                          ) =>
                            sum +
                            Number(
                              variant.stock ||
                                0
                            ),
                          0
                        ) || 0;

                      return (
                        <tr
                          key={
                            product.id
                          }
                          className="border-b align-top hover:bg-zinc-50"
                        >
                          <td className="p-3">
                            {product
                              .imageUrls?.[0] ? (
                              <img
                                src={
                                  product
                                    .imageUrls[0]
                                }
                                alt={
                                  product.name
                                }
                                className="w-16 aspect-square object-cover rounded border"
                              />
                            ) : (
                              "—"
                            )}
                          </td>

                          <td className="p-3 font-semibold">
                            {
                              product.name
                            }
                          </td>

                          <td className="p-3">
                            {getRangeLabel(
                              product.range
                            )}
                          </td>

                          <td className="p-3">
                            {product.brand ||
                              "—"}
                          </td>

                          <td className="p-3">
                            {product.category ||
                              "—"}
                          </td>

                          <td className="p-3">
                            £
                            {
                              product.salePrice ?? product.price
                            }
                          </td>

                          <td className="p-3">
                            {product.sku ||
                              "—"}
                          </td>

                          <td className="p-3">
                            {clothingPreorderAudience(product.tags) ? "Pre-order" : totalStock}
                          </td>

                          <td className="p-3">
                            {renderProductTags(product)}
                          </td>

                          <td className="p-3">
                            <div className="flex flex-wrap gap-2">
                              <button
                                onClick={() =>
                                  handleEdit(
                                    product
                                  )
                                }
                                className="bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700"
                              >
                                Edit
                              </button>
                              <button type="button" disabled={submitting} onClick={() => handleDuplicate(product)} className="bg-emerald-600 text-white px-3 py-1 rounded hover:bg-emerald-700 disabled:opacity-50">Duplicate</button>

                              <CatalogueActions kind="clothing" id={product.id} isPublished={product.isPublished} disabled={submitting || imagesUploading}
                              onVisibilityChange={(isPublished) => setProducts((items) => items.map((item) => item.id === product.id ? { ...item, isPublished } : item))}
                              onDeleted={() => { setProducts((items) => items.filter((item) => item.id !== product.id)); if (editingId === product.id) resetForm(); }} />
                            </div>
                          </td>
                        </tr>
                      );
                    }
                  )}
                </tbody>
              </table>
            </div>
          )}

        {/* CARD VIEW */}
        {!loading &&
          viewMode === "cards" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {filteredProducts.map(
                (product) => {
                  const totalStock =
                    product.variants?.reduce(
                      (
                        sum,
                        variant
                      ) =>
                        sum +
                        Number(
                          variant.stock ||
                            0
                        ),
                      0
                    ) || 0;

                  return (
                    <div
                      key={product.id}
                      className="border rounded shadow bg-white overflow-hidden"
                    >
                      {product
                        .imageUrls?.[0] ? (
                        <img
                          src={
                            product
                              .imageUrls[0]
                          }
                          alt={
                            product.name
                          }
                          className="w-full aspect-square object-cover"
                        />
                      ) : (
                        <div className="w-full aspect-square bg-zinc-200 flex items-center justify-center">
                          No Image
                        </div>
                      )}

                      <div className="p-4 space-y-2">
                        <h2 className="font-bold text-lg">
                          {
                            product.name
                          }
                        </h2>

                        <p>
                          Range:{" "}
                          {getRangeLabel(
                            product.range
                          )}
                        </p>

                        <p>
                          Brand:{" "}
                          {product.brand ||
                            "—"}
                        </p>

                        <p>
                          Category:{" "}
                          {product.category ||
                            "—"}
                        </p>

                        <p>
                          Price: £
                          {
                            product.salePrice ?? product.price
                          }
                        </p>

                        <p>
                          SKU:{" "}
                          {product.sku ||
                            "—"}
                        </p>

                        <p>
                          {clothingPreorderAudience(product.tags) ? "Made to order" : `Stock: ${totalStock}`}
                        </p>

                        <div>{renderProductTags(product)}</div>

                        <div className="pt-2 space-y-1 text-sm">
                          {product.variants?.map(
                            (variant) => (
                              <p
                                key={
                                  variant.id
                                }
                              >
                                {variant.size ||
                                  "—"}{" "}
                                /{" "}
                                {variant.color ||
                                  "—"}{" "}
                                {clothingPreorderAudience(product.tags) ? "" : `— Stock: ${variant.stock}`}
                              </p>
                            )
                          )}
                        </div>

                        <div className="flex flex-wrap gap-2 pt-3">
                          <button
                            onClick={() =>
                              handleEdit(
                                product
                              )
                            }
                            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
                          >
                            Edit
                          </button>
                          <button type="button" disabled={submitting} onClick={() => handleDuplicate(product)} className="bg-emerald-600 text-white px-3 py-1 rounded hover:bg-emerald-700 disabled:opacity-50">Duplicate</button>

                          <CatalogueActions kind="clothing" id={product.id} isPublished={product.isPublished} disabled={submitting || imagesUploading}
                              onVisibilityChange={(isPublished) => setProducts((items) => items.map((item) => item.id === product.id ? { ...item, isPublished } : item))}
                              onDeleted={() => { setProducts((items) => items.filter((item) => item.id !== product.id)); if (editingId === product.id) resetForm(); }} />
                        </div>
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          )}
      </div>
    </AdminLayout>
  );
}
