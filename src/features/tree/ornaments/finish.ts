export const paints = {
  ruby: "#c72d48",
  lagoon: "#118887",
  ube: "#9951ba",
  pink: "#f65b9c",
  mango: "#ffad27",
};
export const trims = {
  gold: "#ffd469",
  pearl: "#fff4df",
  mint: "#83efcd",
  pink: "#ffb6d5",
};
export const patterns = ["stripes", "diamonds"] as const;
export type Finish = {
  color?: keyof typeof paints;
  trim?: keyof typeof trims;
  pattern?: (typeof patterns)[number];
};
export type Palette = { color: string; trim: string };
export function palette(base: Palette, finish?: Finish) {
  return {
    color: finish?.color ? paints[finish.color] : base.color,
    trim: finish?.trim ? trims[finish.trim] : base.trim,
  };
}
