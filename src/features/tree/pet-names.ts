import { petKinds, type Kind } from "./pet-motion";
import type { Appearance, Companion } from "./themes";

const names = {
  aspin: [
    "Bantay",
    "Kidlat",
    "Pogi",
    "Baste",
    "Kulit",
    "Bilog",
    "Chocnut",
    "Tala",
    "Buko",
    "Pandesal",
  ],
  puspin: [
    "Muning",
    "Mingming",
    "Siopao",
    "Tilapia",
    "Dilis",
    "Puti",
    "Ube",
    "Taho",
    "Luna",
    "Malunggay",
  ],
};
export const nameLimit = 14;

export function shuffleName(kind: Kind, previous?: string) {
  const choices = names[kind].filter(
    (name) => name.toLowerCase() !== previous?.trim().toLowerCase(),
  );
  return choices[
    crypto.getRandomValues(new Uint32Array(1))[0] % choices.length
  ];
}

export function choosePets(
  current: Appearance,
  companion: Companion,
): Appearance {
  const next = { ...current, companion };
  delete next.petNames;
  for (const kind of petKinds(companion)) {
    next.petNames ??= {};
    next.petNames[kind] = current.petNames?.[kind]?.trim() || shuffleName(kind);
  }
  return next;
}

// Older trees have no stored names. Pick consistently without writing on read
// or exposing the tree ID to guests.
export function namedAppearance(
  current: Appearance,
  treeId: string,
): Appearance {
  const active = petKinds(current.companion ?? "none");
  if (!active.length) return current;
  const petNames: Appearance["petNames"] = {};
  for (const kind of active) {
    let index = 0;
    for (const char of kind + treeId)
      index = (index * 31 + char.charCodeAt(0)) >>> 0;
    petNames[kind] =
      current.petNames?.[kind] || names[kind][index % names[kind].length];
  }
  return { ...current, petNames };
}
