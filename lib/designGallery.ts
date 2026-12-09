export type GalleryProjectType = "unspecified" | "mockup" | "commission";
export type GalleryCaption = { key: string; title: string; description: string; projectType: GalleryProjectType; updatedAt?: string | null };
export type GalleryImage = { url: string; alt: string; key?: string; title?: string; description?: string; projectType?: GalleryProjectType };
export type GallerySection = { service: string; description?: string; images: GalleryImage[] };
export const galleryIntroKey = "intro";
export const galleryIntroPlaceholder = "Explore a selection of logos, artwork, branding and promotional design by RAF By Design. Open an image for a closer look.";
export const galleryProjectLabel = (type?: GalleryProjectType) => type === "mockup" ? "Mockup concept" : type === "commission" ? "Commission" : "";
export const galleryImageKey = (image: GalleryImage) => image.key || `image:${image.url}`;

export const fallbackGalleryData: GallerySection[] = [
  {
    service: "Logo Design",
    images: [
      { url: "/images/comission__natural_flavours_log.png", alt: "Natural Flavours Logo" },
      { url: "/images/comission__reality_team_tv_logo.png", alt: "Reality Team TV Logo" },
      { url: "/images/comission__table_time_podcast_logo.png", alt: "Table Time Podcast Logo" },
      { url: "/images/duchess_beauty_logo_redesign.png", alt: "Duchess Beauty Logo Redesign" },
      { url: "/images/duchess_beauty_logo_redesign_white.png", alt: "Duchess Beauty Logo Redesign White" },
      { url: "/images/LL Logo White.png", alt: "LL Logo White" },
    ],
  },
  {
    service: "2D Character / Mascot",
    images: [
      { url: "/images/2d_character__model_woman__full_colour___details.png", alt: "Model Woman Character Full Colour" },
      { url: "/images/2d_character__model_woman_2__basic_version.png", alt: "Model Woman Character Basic Version" },
    ],
  },
  {
    service: "Flyers",
    images: [
      { url: "/images/commission__lj_painting_and_decorating_flyer.jpg", alt: "LJ Painting and Decorating Flyer" },
    ],
  },
  {
    service: "Brochures / Menus",
    images: [
      { url: "/images/JSKITCHENANDGRILL MENU BIG.png", alt: "JS Kitchen and Grill Menu" },
      { url: "/images/natural_flavours_new_lunchtime_menu.jpg", alt: "Natural Flavours Lunchtime Menu" },
    ],
  },
  {
    service: "Music Cover Design",
    images: [
      { url: "/images/commission__a__staxx_x_fend_x_yohan__kodak_single.jpg", alt: "Kodak Single Cover" },
      { url: "/images/commission__fend__escape_single.jpg", alt: "Escape Single Cover" },
      { url: "/images/trap_king_chrome__dark_knight_cover.jpg", alt: "Dark Knight Cover" },
    ],
  },
  {
    service: "Business Card",
    images: [
      { url: "/images/commission_liamlensphotgraphy_business_card_design.jpg", alt: "Liam Lens Photography Business Card" },
      { url: "/images/DUCHESS BEAUTY BUSINESS CARD EXAMPLE.png", alt: "Duchess Beauty Business Card" },
    ],
  },
  {
    service: "GIF Design",
    images: [
      { url: "/images/taztaz visual.gif", alt: "TazTaz Visual GIF" },
    ],
  },
];

export function mapFolderToServiceTitle(folderName: string): string {
  const normalized = folderName.toLowerCase().replace(/[-_]/g, " ");
  if (normalized.includes("logo")) return "Logo Design";
  if (normalized.includes("character") || normalized.includes("mascot")) return "2D Character / Mascot";
  if (normalized.includes("flyer")) return "Flyers";
  if (normalized.includes("menu") || normalized.includes("brochure")) return "Brochures / Menus";
  if (normalized.includes("cover") || normalized.includes("music")) return "Music Cover Design";
  if (normalized.includes("card") || normalized.includes("business")) return "Business Card";
  if (normalized.includes("gif") || normalized.includes("animated")) return "GIF Design";

  return folderName.replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}


const concrete = (file: string, title: string, description: string): GalleryImage => ({ url: `https://res.cloudinary.com/dcrkpsnn9/image/upload/${file}`, alt: title, title, description, projectType: "mockup" });
export const suppliedMockups: GallerySection[] = [
 { service: "Logo Design", images: [
  concrete("v1796662102/RAF_Mockup_Business-_Concrete_Records_Logo_Black_White_Alt_uhy38h.png", "Concrete Records — black wordmark", "A black wordmark set over a geometric badge."),
  concrete("v1796662102/RAF_Mockup_Business-_Concrete_Recprds_Logo_Colour_f3a5rp.png", "Concrete Records — tonal logo", "A grey tonal variation of the record-label identity."),
  concrete("v1796662101/RAF_Mockup_Business-_Concrete_Records_Logo_Black_White_czuq8p.png", "Concrete Records — white wordmark", "A white wordmark contrasted with a black geometric badge.")
 ] },
 { service: "Flyers", images: [concrete("v1796662153/Concrete_Records_Flyer_c7dmzd.png", "Concrete Records — event flyer", "An orange event-promotion concept combining bold type and performer photography.")] },
 { service: "Business Card", images: [
  concrete("v1796662140/Concrete_Records_Business_Card_j7uskm.png", "Concrete Records — business card, logo side", "A centred brand mark on a grey gradient background."),
  concrete("v1796662141/Concrete_Records_Business_Card2_ro7san.png", "Concrete Records — business card, information side", "A coordinated information layout with bold typography and a grey gradient.")
 ] },
 { service: "Social Media Design", images: [
  concrete("v1796662178/Concrete_Records_Social_Media_Post_glevpq.png", "Concrete Records — landscape social graphic", "A music-promotion concept with teal-toned photography and white type."),
  concrete("v1796662178/Concrete_Records_Social_Media_Post2_kv17gl.png", "Concrete Records — portrait social graphic", "A vertical adaptation of the music-promotion concept.")
 ] }
];

export function gallerySections(images: unknown): GallerySection[] {
 const groups = new Map<string, GalleryImage[]>(), uploads = new Map<string, GalleryImage[]>();
 if (Array.isArray(images)) for (const image of images) {
  if (!image || typeof image.url !== "string" || !/^https:\/\//.test(image.url) || typeof image.publicId !== "string") continue;
  const service = mapFolderToServiceTitle(String(image.category || "general"));
  const title = typeof image.title === "string" && image.title.trim() ? image.title.trim().slice(0,200) : image.publicId.split("/").pop()?.replace(/[-_]/g, " ") || "Design work";
  const row = { url: image.url, alt: title, title, key: `cloudinary:${image.publicId}` };
  const bucket = image.managedUpload ? uploads : groups;
  bucket.set(service, [...(bucket.get(service) || []), row]);
 }
 const sections = fallbackGalleryData.map(section => ({ ...section, images: [...(uploads.get(section.service) || []), ...(groups.get(section.service) || section.images)] }));
 for (const service of new Set([...groups.keys(),...uploads.keys()])) if (!sections.some(section => section.service === service)) sections.push({ service, images: [...(uploads.get(service) || []),...(groups.get(service) || [])] });
 for (const supplied of suppliedMockups) {
  let section = sections.find(section => section.service === supplied.service);
  if (!section) { section = { service: supplied.service, images: [] }; sections.push(section); }
  for (const image of supplied.images) if (!section.images.some(existing => existing.url === image.url)) section.images.push(image);
 }
 return sections;
}

export function captionFor(image: GalleryImage, captions: Record<string, GalleryCaption>): GalleryCaption {
 const key = galleryImageKey(image), saved = captions[key];
 return { key, title: saved?.title || image.title || image.alt, description: saved ? saved.description : image.description || "", projectType: saved?.projectType || image.projectType || "unspecified", updatedAt: saved?.updatedAt || null };
}

export function parseGalleryCaption(input: Record<string, unknown>): GalleryCaption {
 const text = (key: string, max: number) => { const value = input[key]; if (typeof value !== "string" || value.length > max) throw new Error(`Check the ${key} field.`); return value.trim(); };
 const key = text("key", 2000);
 if (key !== galleryIntroKey && !key.startsWith("image:") && !key.startsWith("cloudinary:")) throw new Error("Invalid gallery item.");
 const title = text("title", 200), description = text("description", 4000);
 const projectType = input.projectType;
 if (!["unspecified", "mockup", "commission"].includes(String(projectType))) throw new Error("Choose a project type.");
 if (key !== galleryIntroKey && !title) throw new Error("Enter a title for this design.");
 return { key, title, description, projectType: projectType as GalleryProjectType };
}
