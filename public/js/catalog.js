const ASYMMETRIC_TYPE_IDS = new Set([2, 3, 5]);

export const TYPES = [
  { id: 1, name: "No extra match", horizontal: ["none", "p1m1"], vertical: ["none", "p1m1"] },
  { id: 2, name: "Mirror in one direction", horizontal: ["none", "p1m1"], vertical: ["fold", "p2mm"] },
  { id: 3, name: "Glide in one direction", horizontal: ["none", "p1m1"], vertical: ["glide", "p2mg"] },
  { id: 4, name: "Mirrors in both directions", horizontal: ["fold", "p2mm"], vertical: ["fold", "p2mm"] },
  { id: 5, name: "Mirror meets glide", horizontal: ["fold", "p2mm"], vertical: ["glide", "p2mg"] },
  { id: 6, name: "Glides in both directions", horizontal: ["glide", "p2mg"], vertical: ["glide", "p2mg"] }
];

export const SAMPLE_IMAGES = [
  { name: "Glaze swatches", file: "glaze-swatches.jpeg" },
  { name: "Portrait detail", file: "portrait-detail.jpeg" },
  { name: "Red chillies", file: "red-chillies.jpeg" },
  { name: "Polygon tiles", file: "polygon-tiles.jpeg" },
  { name: "Cycleway railing", file: "cycleway-railing.jpeg" }
].map(image => ({
  ...image,
  url: new URL(`../assets/images/${image.file}`, import.meta.url).href
}));

export function isAsymmetricType(type) {
  const typeId = typeof type === "object" ? type.id : type;
  return ASYMMETRIC_TYPE_IDS.has(typeId);
}
