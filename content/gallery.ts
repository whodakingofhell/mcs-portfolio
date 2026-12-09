// Design gallery. Add your exports to public/design/ and set `image` for each item.
// Recommended: 1600x1200 WebP, under 300 KB each.
export interface GalleryItem {
  slug: string;
  title: string;
  kind: "Interface redesign" | "Design system" | "Brand graphics";
  tools: string[];
  image?: string;
  alt?: string;
}

export const gallery: GalleryItem[] = [
  { slug: "redesign-1", title: "Interface redesign", kind: "Interface redesign", tools: ["Figma"] },
  { slug: "system-1", title: "Design system", kind: "Design system", tools: ["Figma"] },
  { slug: "brand-1", title: "Brand graphics", kind: "Brand graphics", tools: ["Figma"] },
  { slug: "redesign-2", title: "Mobile screens", kind: "Interface redesign", tools: ["Figma"] },
  { slug: "system-2", title: "Component library", kind: "Design system", tools: ["Figma"] },
  { slug: "brand-2", title: "Social graphics", kind: "Brand graphics", tools: ["Figma"] },
];
