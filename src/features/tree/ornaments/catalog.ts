export interface OrnamentDefinition {
  id: string;
  name: string;
  category: "classic" | "filipino" | "treat";
  surface: "branch" | "ground";
  size: number;
  color: string;
  trim: string;
}

export const catalog = [
  {
    id: "bauble",
    name: "Classic bauble",
    category: "classic",
    surface: "branch",
    size: 0.41,
    color: "#cf252e",
    trim: "#ffca56",
  },
  {
    id: "bell",
    name: "Golden bell",
    category: "classic",
    surface: "branch",
    size: 0.43,
    color: "#ffbd31",
    trim: "#bb2624",
  },
  {
    id: "gift",
    name: "Christmas gift",
    category: "classic",
    surface: "ground",
    size: 0.72,
    color: "#b72132",
    trim: "#ffdb76",
  },
  {
    id: "parol",
    name: "Mini parol",
    category: "filipino",
    surface: "branch",
    size: 0.45,
    color: "#ffd455",
    trim: "#db4921",
  },
  {
    id: "envelope",
    name: "Aginaldo",
    category: "filipino",
    surface: "branch",
    size: 0.44,
    color: "#fff0c5",
    trim: "#cd2631",
  },
  {
    id: "cookie",
    name: "Christmas cookie",
    category: "treat",
    surface: "branch",
    size: 0.4,
    color: "#bf6328",
    trim: "#fff4d4",
  },
  {
    id: "bibingka",
    name: "Bibingka",
    category: "treat",
    surface: "branch",
    size: 0.45,
    color: "#ffbe46",
    trim: "#408245",
  },
  {
    id: "puto-bumbong",
    name: "Puto bumbong",
    category: "treat",
    surface: "branch",
    size: 0.46,
    color: "#a65dc5",
    trim: "#529253",
  },
  {
    id: "capiz-star",
    name: "Capiz star",
    category: "filipino",
    surface: "branch",
    size: 0.48,
    color: "#fff6d5",
    trim: "#96e2dc",
  },
] as const satisfies readonly OrnamentDefinition[];

export type Ornament = (typeof catalog)[number];
export type OrnamentId = Ornament["id"];

export const paintable: OrnamentId[] = [
  "bauble",
  "bell",
  "parol",
  "envelope",
  "capiz-star",
];

export function ornament(id: OrnamentId) {
  return catalog.find((item) => item.id === id)!;
}
