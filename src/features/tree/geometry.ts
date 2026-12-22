import { Color, Float32BufferAttribute } from "three";
import { radial, tiers, type Triple } from "./config";

// Flat triangles keep the folds of each pine skirt crisp without a texture.
class Facets {
  positions: number[] = [];
  colors: number[] = [];

  triangle(a: Triple, b: Triple, c: Triple, color: Color) {
    this.positions.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) this.colors.push(color.r, color.g, color.b);
  }

  attributes() {
    return {
      position: new Float32BufferAttribute(this.positions, 3),
      color: new Float32BufferAttribute(this.colors, 3),
    };
  }
}

export function pineGeometry(shell = false) {
  const pine = new Facets();
  tiers.forEach(({ y, radius, height, tips }, level) => {
    const segments = tips * 4;
    // Offset the ridges and vary their lengths so successive tiers interlock.
    const ring = (scale: number, rise: number, fold: number) =>
      Array.from({ length: segments }, (_, i) => {
        const angle = (i * Math.PI * 2) / segments + level * 0.73;
        const ridge = (1 + Math.cos((i * Math.PI) / 2)) / 2;
        const tip = ridge * (0.82 + 0.18 * Math.sin(angle * 5 + level));
        return radial(
          angle,
          radius * scale * (1 - fold * (1 - tip) * 0.21),
          y + height * rise - fold * tip * 0.26,
        );
      });
    const rows = [
      ring(0.01, 1, 0),
      ring(0.52, 0.37, 0.4),
      ring(0.81, 0.12, 0.65),
      ring(1, 0.04, 1),
    ];
    const green = new Color(
      shell
        ? level % 2
          ? "#248881"
          : "#176777"
        : level % 2
          ? "#198063"
          : "#126c53",
    );
    for (let i = 0; i < segments; i++) {
      const j = (i + 1) % segments;
      const shade = 0.87 + Math.sin(i * 13 + level) * 0.13;
      for (let row = 1; row < rows.length; row++) {
        const upper = rows[row - 1],
          lower = rows[row];
        const color = green
          .clone()
          .multiplyScalar([0, 0.42, 0.78, 1.14][row] * shade);
        pine.triangle(upper[i], lower[i], lower[j], color);
        // Pearl-edged tips use the existing triangles, without another mesh.
        if (shell && row === 3 && i % 4 === 0)
          color.lerp(new Color("#9dddd0"), 0.32);
        pine.triangle(upper[i], lower[j], upper[j], color);
      }
      pine.triangle(
        rows[3][j],
        rows[3][i],
        [0, y - 0.06, 0],
        new Color("#073c32"),
      );
    }
  });
  return pine.attributes();
}

export function parolGeometry(
  shell = false,
  classic = false,
  accents?: { color: string; trim: string },
) {
  const star = new Facets();
  const rays = shell ? 8 : 5;
  const points: Triple[] = Array.from({ length: rays * 2 }, (_, i) => {
    const angle = (i * Math.PI) / rays;
    const radius =
      i % 2 ? (shell ? 0.29 : 0.235) : shell && i % 4 === 2 ? 0.46 : 0.56;
    return [radius * Math.sin(angle), radius * Math.cos(angle), 0];
  });
  const front = accents
    ? [accents.color, accents.trim]
    : shell
      ? ["#fff9df", "#acf0eb"]
      : ["#fff0a1", "#ffac23"];
  const back = accents
    ? [accents.trim, accents.color]
    : shell
      ? ["#93d7cf", "#fff6d7"]
      : ["#ff9920", "#ffe782"];
  points.forEach((point, i) => {
    const next = points[(i + 1) % points.length];
    star.triangle(next, point, [0, 0, 0.18], new Color(front[i % 2]));
    star.triangle(point, next, [0, 0, -0.18], new Color(back[i % 2]));
  });
  if (classic) return star.attributes();
  // A thin painted frame on both sides echoes the ribs of a capiz parol.
  points.forEach((point, i) => {
    const next = points[(i + 1) % points.length];
    for (const sign of [1, -1]) {
      const rim = (p: Triple, scale: number): Triple => [
        scale * p[0],
        scale * p[1],
        sign * 0.027,
      ];
      const frame = new Color(shell ? "#b47830" : "#c0461c");
      const a = rim(point, 1.02),
        b = rim(next, 1.02);
      const c = rim(point, 0.9),
        d = rim(next, 0.9);
      if (sign > 0) {
        star.triangle(a, c, b, frame);
        star.triangle(c, d, b, frame);
      } else {
        star.triangle(b, c, a, frame);
        star.triangle(b, d, c, frame);
      }
    }
  });
  return star.attributes();
}

export function garlands() {
  const bulbs: Triple[] = [];
  const wire: number[] = [];
  tiers.forEach(({ radius, y, tips }, level) => {
    const loops = Math.ceil(tips / 3);
    const count = loops * 12;
    for (let i = 0; i <= count; i++) {
      const angle = (i * Math.PI * 2) / count;
      const wave = Math.cos(angle * loops + level);
      const point = radial(
        angle,
        radius * (0.843 - 0.099 * wave),
        y + 0.129 + wave * 0.112,
      );
      if (i % 2 === 0 && i < count) bulbs.push(point);
      if (i > 0) wire.push(...point);
      if (i < count) wire.push(...point);
    }
  });
  return { bulbs, wire: new Float32BufferAttribute(wire, 3) };
}

// Diamond pattern around the planter, aligned to its taper.
export function inlayGeometry() {
  const band = new Facets();
  for (let i = 0; i < 24; i++) {
    const angle = (i * Math.PI) / 12;
    const left = radial(angle - 0.11, 0.66, 0.25);
    const right = radial(angle + 0.11, 0.66, 0.25);
    const top = radial(angle, 0.7, 0.39);
    const bottom = radial(angle, 0.624, 0.12);
    band.triangle(left, right, top, new Color("#ffe394"));
    band.triangle(left, bottom, right, new Color("#e19436"));
  }
  return band.attributes();
}
