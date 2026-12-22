import { palette, type Finish } from "./finish";
import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  LatheGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector2,
} from "three";
import { parolGeometry } from "../geometry";
import type { Ornament } from "./catalog";

// Bake each small model into one colored triangle buffer, shared by all its instances.
export function buildModel(
  item: Ornament,
  wrapping?: { color: string; trim: string },
  finish?: Finish,
) {
  const { id } = item;
  const { color, trim } = palette(finish ? item : (wrapping ?? item), finish);
  const positions: number[] = [];
  const colors: number[] = [];
  function part(shape: BufferGeometry, tint?: string, x = 0, y = 0, z = 0) {
    shape.translate(x, y, z);
    const { position, color } = shape.attributes;
    const pigment = new Color(tint);
    const index = shape.getIndex();
    for (let i = 0; i < (index?.count ?? position.count); i++) {
      const j = index ? index.getX(i) : i;
      positions.push(position.getX(j), position.getY(j), position.getZ(j));
      if (color) colors.push(color.getX(j), color.getY(j), color.getZ(j));
      else colors.push(pigment.r, pigment.g, pigment.b);
    }
    shape.dispose();
  }
  const ring = (r: number, t: number) => new TorusGeometry(r, t, 5, 18);
  const ball = (r: number) => new SphereGeometry(r, 12, 8);
  const gold = "#f6ae28";
  if (id !== "gift") {
    // Return the hanging cord into the pine skirt along local -Z.
    part(
      new CylinderGeometry(0.018, 0.018, 1.45, 5).rotateX(-1.46),
      gold,
      0,
      0.66,
      -0.72,
    );
    part(ring(0.085, 0.022), gold, 0, 0.52);
  }
  switch (id) {
    case "bauble":
      part(ball(0.46), color);
      part(new CylinderGeometry(0.11, 0.13, 0.13, 10), trim, 0, 0.43);
      part(ring(0.453, 0.033).rotateX(Math.PI / 2), trim);
      part(ball(0.065), "#fff1ce", -0.2, 0.22, 0.32);
      break;
    case "bell":
      part(
        new LatheGeometry(
          [
            [0, 0.43],
            [0.18, 0.4],
            [0.29, 0.26],
            [0.35, -0.12],
            [0.47, -0.28],
            [0.47, -0.35],
            [0, -0.35],
          ]
            .map(([x, y]) => new Vector2(x, y))
            .reverse(),
          18,
        ),
        color,
      );
      part(ring(0.355, 0.035).rotateX(Math.PI / 2), trim, 0, -0.12);
      part(ball(0.115), gold, 0, -0.39);
      for (const side of [-1, 1])
        part(
          ball(0.14)
            .scale(1.35, 0.8, 0.6)
            .rotateZ(0.3 * side),
          trim,
          0.14 * side,
          0.36,
          0.15,
        );
      break;
    case "gift":
      // Two-sided woven accents, baked into the same triangle buffer.
      if (finish?.pattern)
        for (const side of [-1, 1]) {
          if (finish.pattern === "stripes") {
            for (const y of [-0.31, -0.19])
              part(
                new BoxGeometry(0.766, 0.042, 0.018),
                trim,
                0,
                y,
                side * 0.33,
              );
          } else
            for (const x of [-0.22, 0.22])
              part(
                new BoxGeometry(0.129, 0.129, 0.018).rotateZ(Math.PI / 4),
                trim,
                x,
                -0.235,
                side * 0.33,
              );
        }
      if (wrapping) {
        // A crossed satin sash, knot and tilted capiz-colored gift tag.
        part(new BoxGeometry(0.88, 0.74, 0.115), trim, 0, -0.06);
        part(ball(0.092), gold, 0, 0.37);
        part(
          new BoxGeometry(0.16, 0.22, 0.022).rotateZ(-0.38),
          "#fff3d6",
          0.17,
          0.13,
          0.38,
        );
        part(ball(0.034), gold, 0.17, 0.14, 0.398);
      }
      part(new BoxGeometry(0.76, 0.68, 0.65), color, 0, -0.09);
      part(new BoxGeometry(0.86, 0.19, 0.72), color, 0, 0.2);
      part(new BoxGeometry(0.14, 0.72, 0.735), trim, 0, -0.07);
      part(new BoxGeometry(0.875, 0.12, 0.74), trim, 0, 0.06);
      for (const side of [-1, 1])
        part(
          ring(0.125, 0.04)
            .scale(1.2, 0.7, 1)
            .rotateZ(side * 0.45),
          trim,
          side * 0.15,
          0.39,
        );
      break;
    case "bibingka":
      // Fluted banana leaf, toasted cake and three slices of salted egg.
      part(
        new CylinderGeometry(0.49, 0.38, 0.19, 12).rotateX(Math.PI / 2),
        trim,
      );
      part(ball(0.412).scale(1, 1, 0.36), color, 0, 0, 0.08);
      for (let i = 0; i < 3; i++) {
        const a = (i * 2 * Math.PI) / 3;
        const x = 0.19 * Math.sin(a),
          y = 0.19 * Math.cos(a);
        part(
          new SphereGeometry(0.115, 8, 4).scale(1, 0.66, 0.36).rotateZ(a),
          "#fff7da",
          x,
          y,
          0.21,
        );
        part(new SphereGeometry(0.055, 6, 4), "#df5d22", x, y, 0.224);
      }
      break;
    case "puto-bumbong":
      part(new BoxGeometry(0.8, 0.81, 0.09).rotateZ(-0.11), trim);
      for (const side of [-1, 0, 1]) {
        const x = 0.235 * side;
        part(
          new CylinderGeometry(0.111, 0.111, 0.76, 9).rotateZ(-0.14),
          color,
          x,
          0,
          0.105,
        );
        for (let i = 0; i < 4; i++) {
          const y = i * 0.16 - 0.24;
          part(
            new BoxGeometry(0.13, 0.047, 0.038).rotateZ(i % 2 ? 0.45 : -0.24),
            "#fff3d7",
            x + 0.14 * y,
            y,
            0.212,
          );
        }
      }
      part(
        new BoxGeometry(0.18, 0.15, 0.052).rotateZ(0.35),
        "#ffc843",
        0.04,
        0.12,
        0.25,
      );
      break;
    case "capiz-star":
    case "parol": {
      const star = parolGeometry(
        id === "capiz-star",
        false,
        finish ? { color, trim } : undefined,
      );
      const shape = new BufferGeometry();
      shape.setAttribute("position", star.position);
      shape.setAttribute("color", star.color);
      part(shape);
      if (id === "capiz-star") {
        part(ring(0.406, 0.024), gold);
        part(new SphereGeometry(0.09, 8, 6), color, 0, 0, 0.18);
        break;
      }
      part(ring(0.45, 0.033), color);
      for (const side of [-1, 1])
        part(
          new CylinderGeometry(0.02, 0.08, 0.28, 6).rotateZ(side * 0.36),
          trim,
          side * 0.36,
          -0.49,
        );
      break;
    }
    case "envelope":
      part(new BoxGeometry(1, 0.66, 0.12), color);
      part(new CylinderGeometry(0.021, 0.021, 0.16, 5), gold, 0, 0.4);
      for (const side of [-1, 1]) {
        part(
          new BoxGeometry(0.59, 0.033, 0.018).rotateZ(side * 0.57),
          gold,
          side * 0.24,
          0.14,
          0.067,
        );
      }
      part(ball(0.128).scale(1, 1, 0.35), trim, 0, -0.035, 0.09);
      break;
    case "cookie":
      part(
        new CylinderGeometry(0.48, 0.48, 0.16, 24).rotateX(Math.PI / 2),
        color,
      );
      part(ring(0.385, 0.03), trim, 0, 0, 0.085);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        part(
          ball(0.066),
          "#65331c",
          0.25 * Math.cos(a),
          0.25 * Math.sin(a),
          0.075,
        );
      }
      part(ball(0.095), trim, 0, 0, 0.08);
      break;
  }
  return {
    position: new Float32BufferAttribute(positions, 3),
    color: new Float32BufferAttribute(colors, 3),
  };
}
