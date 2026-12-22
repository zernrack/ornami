import { useFrame } from "@react-three/fiber";
import { memo, useLayoutEffect, useMemo, useRef } from "react";
import {
  BufferGeometry,
  ConeGeometry,
  Group,
  SphereGeometry,
  TorusGeometry,
} from "three";
import type { Companion } from "./themes";
import { paintedModel } from "./painted-model";

type Kind = Exclude<Companion, "none">;

// A seated caramel dog with one folded ear, or a blue-grey tuxedo cat.
// Model origin is between the paws. The scarf and bell share the coat buffer.
function buildPet(kind: Kind) {
  const cat = kind === "puspin";
  const { part, attributes } = paintedModel();
  const coat = cat ? "#44516b" : "#ca6c27";
  const dark = cat ? "#252941" : "#70351c";
  const cream = "#fff1ce",
    ink = "#231323";
  const scarf = cat ? "#068071" : "#c32028";
  function oval(
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tilt = 0,
  ) {
    part(
      new SphereGeometry(1, 10, 6).scale(w, h, d).rotateZ(tilt),
      color,
      x,
      y,
      z,
    );
  }
  oval("#b78052", 0, 0, 0, 0.47, 0.027, 0.34);
  // Curled tail peeking out beside the haunch.
  part(
    new TorusGeometry(0.18, 0.065, 5, 14, Math.PI * 1.3).rotateZ(-2.05),
    coat,
    0.34,
    0.31,
    -0.12,
  );
  oval(cream, 0.266, 0.473, -0.12, 0.072, 0.073, 0.071);
  oval(coat, 0, 0.36, -0.035, 0.287, 0.38, 0.254);
  oval(cream, 0, 0.4, 0.153, 0.175, 0.248, 0.116);
  for (const s of [-1, 1]) {
    oval(coat, 0.202 * s, 0.175, -0.02, 0.151, 0.159, 0.19);
    oval(coat, 0.125 * s, 0.235, 0.193, 0.088, 0.195, 0.083);
    oval(cream, 0.132 * s, 0.079, 0.23, 0.109, 0.076, 0.12);
  }
  oval(scarf, 0, 0.604, 0, 0.301, 0.104, 0.28);
  oval(scarf, 0.17, 0.487, 0.205, 0.08, 0.18, 0.049, 0.44);
  oval("#ffbc32", 0, 0.548, 0.282, 0.069, 0.074, 0.05);
  oval(coat, 0, 0.923, 0.02, 0.392, 0.342, 0.33);
  for (const s of [-1, 1]) {
    if (!cat && s === 1) {
      oval(dark, 0.35, 1.016, 0.048, 0.139, 0.222, 0.105, 0.27);
    } else {
      const tilt = -s * (cat ? 0.26 : 0.49);
      part(
        new ConeGeometry(0.175, 0.378, 6).rotateZ(tilt),
        dark,
        s * 0.256,
        1.19,
        0,
      );
      part(
        new ConeGeometry(0.104, 0.223, 6).rotateZ(tilt),
        "#ee937c",
        s * 0.26,
        1.204,
        0.07,
      );
    }
    if (!cat && s === -1)
      oval(dark, -0.18, 0.965, 0.258, 0.144, 0.166, 0.065, -0.29);
    oval(ink, s * 0.16, 0.944, 0.323, 0.054, 0.068, 0.035);
    oval("#ffffff", s * 0.16 - 0.014, 0.967, 0.354, 0.017, 0.018, 0.01);
    oval(cream, s * 0.068, 0.821, 0.316, 0.125, 0.106, 0.095);
  }
  oval(
    cat ? "#dd7769" : ink,
    0,
    0.867,
    0.411,
    cat ? 0.047 : 0.072,
    0.045,
    0.036,
  );
  if (cat) {
    for (const s of [-1, 1])
      for (const y of [0.787, 0.838])
        oval(
          cream,
          0.283 * s,
          y,
          0.299,
          0.138,
          0.012,
          0.012,
          s * (y - 0.814) * 4,
        );
  } else oval("#f97370", 0, 0.748, 0.356, 0.058, 0.079, 0.039);
  const { position, color } = attributes();
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", position);
  geometry.setAttribute("color", color);
  geometry.computeVertexNormals();
  return geometry;
}

export const Pet = memo(function Pet({
  kind,
  gifts,
  reduced,
}: {
  kind: Kind;
  gifts: boolean;
  reduced: boolean;
}) {
  const model = useMemo(() => buildPet(kind), [kind]);
  const anchor = useRef<Group>(null);
  const pose = useRef<Group>(null);

  const elapsed = useRef(0);
  // Keep attributes attached until disposal so Three releases all three GPU buffers.
  useLayoutEffect(() => () => model.dispose(), [model]);
  useFrame(({ camera, invalidate }, delta) => {
    // Follow only azimuth so the pet always sits beside the rotating tree,
    // outside the full gift ring and away from projected greeting targets.
    anchor.current!.rotation.y = Math.atan2(
      camera.position.x,
      camera.position.z,
    );
    const time = (elapsed.current = reduced
      ? 1
      : Math.min(1, elapsed.current + Math.min(delta, 0.05)));
    // One curious lean on arrival, then return to demand-only rendering.
    pose.current!.rotation.z = 0.11 * Math.sin(time * Math.PI) ** 2;
    if (time < 1) invalidate();
  });
  return (
    <group ref={anchor}>
      <group
        ref={pose}
        position={[gifts ? 3.23 : 2.61, 0, 0]}
        rotation-y={-0.52}
        scale={kind === "puspin" ? 0.87 : 0.96}
      >
        <mesh geometry={model}>
          <meshStandardMaterial vertexColors flatShading roughness={0.86} />
        </mesh>
      </group>
    </group>
  );
});
