import { memo, useLayoutEffect, useMemo, useRef } from "react";
import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  InstancedMesh,
  Matrix4,
} from "three";
import {
  inlayGeometry,
  garlands,
  parolGeometry,
  pineGeometry,
} from "./geometry";
import { lightStyles, type Glow, type Appearance } from "./themes";
import { createSlots } from "./slots";
import type { Triple } from "./config";

function FacetedShape({ build }: { build: typeof pineGeometry }) {
  const geometry = useMemo(() => {
    const attributes = build();
    const result = new BufferGeometry();
    result.setAttribute("position", attributes.position);
    result.setAttribute("color", attributes.color);
    result.computeVertexNormals();
    return result;
  }, [build]);
  useLayoutEffect(() => () => geometry.dispose(), [geometry]);
  return <primitive attach="geometry" object={geometry} />;
}

function Beads({
  points,
  radius,
  colors,
}: {
  points: Triple[];
  radius: number;
  colors: readonly string[];
}) {
  const mesh = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const matrix = new Matrix4();
    const instances = mesh.current!;
    const tint = new Color();
    points.forEach((p, i) => {
      instances.setMatrixAt(i, matrix.makeTranslation(...p));
      instances.setColorAt(i, tint.set(colors[i % colors.length]));
    });
    if (instances.instanceColor) instances.instanceColor.needsUpdate = true;
    instances.instanceMatrix.needsUpdate = true;
    instances.computeBoundingSphere();
  }, [points, colors]);
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, points.length]}>
      <sphereGeometry args={[radius, 8, 6]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
}

type StyleProps = { shell: boolean };
function FairyLights({ shell, lights }: StyleProps & { lights: Glow }) {
  const colors = lightStyles[lights].colors;
  const { wire, bulbs } = useMemo(() => garlands(), []);
  const texture = useMemo(() => glow(), []);
  const tones = useRef<Float32BufferAttribute>(null);
  const buffer = useMemo(() => new Float32Array(bulbs.length * 3), [bulbs]);
  useLayoutEffect(() => {
    const tint = new Color();
    bulbs.forEach((_, i) => {
      tint.set(colors[i % colors.length]);
      tones.current!.setXYZ(i, tint.r, tint.g, tint.b);
    });
    tones.current!.needsUpdate = true;
  }, [bulbs, colors]);
  const halos = useMemo(
    () => new Float32BufferAttribute(bulbs.flat(), 3),
    [bulbs],
  );
  return (
    <>
      <lineSegments>
        <bufferGeometry>
          <primitive object={wire} attach="attributes-position" />
        </bufferGeometry>
        <lineBasicMaterial color={shell ? "#f4dfb5" : "#d89e41"} />
      </lineSegments>
      <Beads points={bulbs} radius={shell ? 0.052 : 0.043} colors={colors} />
      <points>
        <bufferGeometry>
          <float32BufferAttribute
            ref={tones}
            args={[buffer, 3]}
            attach="attributes-color"
          />
          <primitive object={halos} attach="attributes-position" />
        </bufferGeometry>
        <pointsMaterial
          vertexColors
          toneMapped={false}
          transparent
          depthWrite={false}
          size={0.4}
        >
          <canvasTexture attach="map" args={[texture]} />
        </pointsMaterial>
      </points>
    </>
  );
}

function glow() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "#ffffff");
  gradient.addColorStop(0.28, "#ffffffbb");
  gradient.addColorStop(1, "#ffffff00");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  return canvas;
}

const capizPine = () => pineGeometry(true);
const capizStar = () => parolGeometry(true);
function Parol({ shell }: StyleProps) {
  return (
    <group position-y={5.47}>
      <mesh>
        <FacetedShape build={shell ? capizStar : parolGeometry} />
        <meshBasicMaterial toneMapped={false} vertexColors />
      </mesh>
      <mesh>
        <torusGeometry args={[shell ? 0.415 : 0.47, 0.028, 6, 40]} />
        <meshStandardMaterial color="#c67822" metalness={0.35} />
      </mesh>
      <mesh scale-z={2.5}>
        <sphereGeometry args={[0.085, 10, 6]} />
        <meshBasicMaterial color="#fff8cb" toneMapped={false} />
      </mesh>
      {[-1, 1].map((side) => (
        <group
          key={side}
          position={[side * 0.32, -0.42, 0]}
          rotation-z={side * 0.35}
        >
          <mesh position-y={-0.13}>
            {shell ? (
              <octahedronGeometry args={[0.093]} />
            ) : (
              <cylinderGeometry args={[0.025, 0.09, 0.34, 6]} />
            )}
            <meshStandardMaterial color={shell ? "#fff3d0" : "#cb2621"} />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.061, 8, 6]} />
            <meshStandardMaterial color="#ffc653" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function ClassicStar() {
  return (
    <mesh position-y={5.47}>
      <FacetedShape build={classicGeometry} />
      <meshStandardMaterial
        vertexColors
        metalness={0.28}
        roughness={0.36}
        flatShading
        emissive="#774009"
      />
    </mesh>
  );
}
const classicGeometry = () => parolGeometry(false, true);

function Base({ design }: { design: Required<Appearance>["base"] }) {
  const shell = design === "lagoon",
    brass = design === "brass";
  return (
    <group>
      <mesh position-y={0.78}>
        <cylinderGeometry args={[0.19, 0.22, 1.08, 12]} />
        <meshStandardMaterial color="#894427" flatShading />
      </mesh>
      <mesh position-y={0.585} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.7, 32]} />
        <meshStandardMaterial color="#57281f" />
      </mesh>
      <mesh position-y={0.29}>
        <cylinderGeometry args={[0.73, 0.58, 0.58, 32]} />
        <meshStandardMaterial
          metalness={brass ? 0.56 : 0.1}
          roughness={brass ? 0.34 : 0.7}
          color={brass ? "#e09835" : shell ? "#166476" : "#b72523"}
          flatShading
        />
      </mesh>
      {brass ? (
        <mesh position-y={0.29}>
          <cylinderGeometry args={[0.688, 0.626, 0.22, 32]} />
          <meshStandardMaterial color="#7e3d22" metalness={0.4} />
        </mesh>
      ) : (
        <mesh>
          <FacetedShape build={inlayGeometry} />
          <meshBasicMaterial vertexColors toneMapped={false} />
        </mesh>
      )}
      {[0.07, 0.44, 0.56].map((y) => (
        <mesh key={y} position-y={y} rotation-x={Math.PI / 2}>
          <torusGeometry
            args={[0.58 + y * 0.26, y === 0.44 ? 0.014 : 0.035, 6, 32]}
          />
          <meshStandardMaterial
            color={shell ? "#fff0cf" : "#ffc55e"}
            metalness={0.3}
          />
        </mesh>
      ))}
    </group>
  );
}

export const TreeModel = memo(function TreeModel({
  inspect,
  shell,
  base,
  topper,
  lights,
}: StyleProps &
  Required<Pick<Appearance, "base" | "topper">> & {
    lights: Glow;
    inspect: boolean;
  }) {
  const markers = useMemo(
    () => (inspect ? createSlots().map((s) => s.position) : []),
    [inspect],
  );
  return (
    <>
      <Base design={base} />
      <mesh>
        <FacetedShape build={shell ? capizPine : pineGeometry} />
        <meshStandardMaterial
          vertexColors
          flatShading
          color={shell ? "#edffff" : "#fffaf0"}
        />
      </mesh>
      <FairyLights shell={shell} lights={lights} />
      {topper === "classic" ? (
        <ClassicStar />
      ) : (
        <Parol shell={topper === "capiz"} />
      )}
      {process.env.NODE_ENV === "development" && inspect && (
        <Beads points={markers} colors={["#ff41ee"]} radius={0.074} />
      )}
    </>
  );
});
