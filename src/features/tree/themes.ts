// Both styles share the same branch profile and floor anchors.
export const pasko = {
  id: "pasko-v1",
  name: "Paskong Pinoy",
  description: "A red and gold parol, warm lights and a woven planter.",
  lightColor: "#ffda92",
  glow: { gold: "#ffe6ae", rose: "#ffc9bd", pine: "#bfdfc5" },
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
  glow: { gold: "#ffecc8", rose: "#f0d6e7", pine: "#b7e4e5" },
  wraps: [
    { color: "#217988", trim: "#ffdfa4" },
    { color: "#ffedcd", trim: "#28676b" },
    { color: "#b26475", trim: "#fff0ce" },
  ],
};
export function backdrop(
  id: string | undefined,
  glow: keyof typeof pasko.glow,
) {
  const theme = themeFor(id);
  const edge = theme === capiz ? "#ecf6f4 62%, #fffaef" : "transparent 53%";
  return {
    backgroundImage: `radial-gradient(ellipse at 66% 42%, ${theme.glow[glow]}, ${edge})`,
  };
}
export const treeThemes = [pasko, capiz];
export function themeFor(id?: string) {
  return id === capiz.id ? capiz : pasko;
}
