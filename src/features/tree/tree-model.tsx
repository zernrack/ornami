import { memo, useLayoutEffect, useMemo, useRef } from "react";
import {
  BufferGeometry,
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
import { createSlots } from "./slots";
import type { Triple } from "./config";

function FacetedShape({ build }: { build: typeof pineGeometry }) {
  const attributes = useMemo(() => build(), [build]);
  const geometry = useRef<BufferGeometry>(null);
  useLayoutEffect(() => geometry.current?.computeVertexNormals(), [attributes]);
  return (
    <bufferGeometry ref={geometry}>
      <primitive object={attributes.position} attach="attributes-position" />
      <primitive object={attributes.color} attach="attributes-color" />
    </bufferGeometry>
  );
}

function Beads({
  points,
  radius,
  color,
}: {
  points: Triple[];
  radius: number;
  color: string;
}) {
  const mesh = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const matrix = new Matrix4();
    const instances = mesh.current!;
    points.forEach((p, i) =>
      instances.setMatrixAt(i, matrix.makeTranslation(...p)),
    );
    instances.instanceMatrix.needsUpdate = true;
    instances.computeBoundingSphere();
  }, [points]);
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, points.length]}>
      <sphereGeometry args={[radius, 8, 6]} />
      <meshBasicMaterial toneMapped={false} color={color} />
    </instancedMesh>
  );
}

type StyleProps = { shell: boolean };
function FairyLights({ shell }: StyleProps) {
  const { wire, bulbs } = useMemo(() => garlands(), []);
  const texture = useMemo(() => glow(shell), [shell]);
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
      <Beads
        points={bulbs}
        radius={shell ? 0.052 : 0.043}
        color={shell ? "#fffef6" : "#fff6b5"}
      />
      <points>
        <bufferGeometry>
          <primitive object={halos} attach="attributes-position" />
        </bufferGeometry>
        <pointsMaterial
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

function glow(shell: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "#fffbd2");
  gradient.addColorStop(0.28, shell ? "#c0fff5cf" : "#ffbd3ec0");
  gradient.addColorStop(1, "#ffac2300");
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

function Base({ shell }: StyleProps) {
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
          color={shell ? "#166476" : "#b72523"}
          flatShading
        />
      </mesh>
      <mesh>
        <FacetedShape build={inlayGeometry} />
        <meshBasicMaterial vertexColors toneMapped={false} />
      </mesh>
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
}: StyleProps & {
  inspect: boolean;
}) {
  const markers = useMemo(
    () => (inspect ? createSlots().map((s) => s.position) : []),
    [inspect],
  );
  return (
    <>
      <Base shell={shell} />
      <mesh>
        <FacetedShape build={shell ? capizPine : pineGeometry} />
        <meshStandardMaterial
          vertexColors
          flatShading
          color={shell ? "#edffff" : "#fffaf0"}
        />
      </mesh>
      <FairyLights shell={shell} />
      <Parol shell={shell} />
      {process.env.NODE_ENV === "development" && inspect && (
        <Beads points={markers} color="#ff41ee" radius={0.074} />
      )}
    </>
  );
});
