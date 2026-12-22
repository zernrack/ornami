import { BufferGeometry, Color, Float32BufferAttribute } from "three";
// Bake tinted procedural parts into one draw, without a texture atlas.
export function paintedModel() {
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
  return {
    part,
    attributes: () => ({
      position: new Float32BufferAttribute(positions, 3),
      color: new Float32BufferAttribute(colors, 3),
    }),
  };
}
