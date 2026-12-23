// Both styles share the same branch profile and floor anchors.
export const pasko = {
  id: "pasko-v1",
  name: "Paskong Pinoy",
  description: "A red and gold parol, warm lights and a woven planter.",
  lightColor: "#ffda92",
  glow: {
    multicolor: "#ffddc7",
    gold: "#ffe6ae",
    rose: "#ffc9bd",
    pine: "#bfdfc5",
  },
  wraps: [
    { color: "#13735f", trim: "#ffcf63" },
    { color: "#ecab39", trim: "#92263e" },
    { color: "#ab3556", trim: "#fff2cd" },
  ],
};
export const capiz = {
  id: "capiz-v1",
  name: "Capiz Christmas",
  description: "A pearl star, sea-glass pine and champagne ribbons.",
  lightColor: "#ccefff",
  glow: {
    multicolor: "#e8d6fa",
    gold: "#ffecc8",
    rose: "#f0d6e7",
    pine: "#b7e4e5",
  },
  wraps: [
    { color: "#217988", trim: "#ffdfa4" },
    { color: "#ffedcd", trim: "#28676b" },
    { color: "#b26475", trim: "#fff0ce" },
  ],
};
export function backdrop(
  id: string | undefined,
  glow: Glow,
  choices?: Appearance,
) {
  const theme = themeFor(id);
  const edge = theme === capiz ? "#ecf6f4 62%, #fffaef" : "transparent 53%";
  return {
    backgroundImage: `radial-gradient(ellipse at 66% 42%, ${environments[choices?.environment ?? "theme"].color ?? theme.glow[glow]}, ${edge})`,
  };
}
export const treeThemes = [pasko, capiz];
export function themeFor(id?: string) {
  return id === capiz.id ? capiz : pasko;
}

export const lightStyles = {
  gold: { label: "Warm gold", colors: ["#fff6b5"] },
  multicolor: {
    label: "Multicolor",
    colors: ["#ff4568", "#ffc842", "#61eeff", "#e693ff", "#80ff90"],
  },
  rose: { label: "Rose", colors: ["#ff85ad", "#ffd0d4"] },
  pine: { label: "Pine", colors: ["#67ffc8", "#d4ff9f"] },
} as const;
export const toppers = {
  parol: "Filipino parol",
  capiz: "Capiz star",
  classic: "Classic star",
} as const;
export const bases = {
  woven: "Red weave",
  lagoon: "Sea glass",
  brass: "Brass pot",
} as const;
export interface Environment {
  label: string;
  art: string | null;
  color: string | null;
  description?: string;
  illustratedSky?: boolean;
  rim?: string;
  swatches?: readonly string[];
}

export const environments = {
  theme: { label: "Theme glow", art: null, color: null },
  lanterns: { label: "Parol lane", art: "/parol-lane.svg", color: "#ffc6a5" },
  hills: { label: "Baguio dawn", art: "/baguio.svg", color: "#b3dadf" },
  "simbang-gabi": {
    label: "Simbang Gabi",
    art: "/simbang-gabi.svg",
    color: "#ffdbb4",
    rim: "#ffb354",
    illustratedSky: true,
    swatches: ["#353960", "#cf7880", "#ffc657"],
    description:
      "Parols light the way to nine Filipino Christmas Masses, often held before dawn.",
  },
} as const satisfies Record<string, Environment>;

export const companions = {
  none: "No pet",
  aspin: "Aspin",
  puspin: "Puspin",
  both: "Both",
} as const;
export type Companion = keyof typeof companions;
export type Glow = keyof typeof lightStyles;
export type Appearance = {
  companion?: Companion;
  petNames?: Partial<Record<"aspin" | "puspin", string>>;
  topper?: keyof typeof toppers;
  base?: keyof typeof bases;
  environment?: keyof typeof environments;
};

export function appearanceFor(id?: string, choices?: Appearance) {
  const shell = themeFor(id) === capiz;
  return {
    topper: choices?.topper ?? (shell ? "capiz" : "parol"),
    base: choices?.base ?? (shell ? "lagoon" : "woven"),
    environment: choices?.environment ?? "theme",
  } as const;
}
