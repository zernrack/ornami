import { memo, useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { BufferGeometry, InstancedMesh, Object3D, Vector3 } from "three";
import { limits, giftLayout, giftPose } from "./gifts";
import { catalog, ornament, type Ornament } from "./catalog";
import type { Placement } from "./editor";
import { facesViewer, slotMap, slots } from "./anchors";
import { buildModel } from "./models";

type Wrap = { color: string; trim: string };
function Instances({
  item,
  placed,
  wrap,
}: {
  wrap?: Wrap;
  item: Ornament;
  placed: readonly (Placement | number)[];
}) {
  const attributes = useMemo(() => buildModel(item, wrap), [item, wrap]);
  const mesh = useRef<InstancedMesh>(null);
  const geometry = useRef<BufferGeometry>(null);
  useLayoutEffect(() => geometry.current?.computeVertexNormals(), [attributes]);
  useLayoutEffect(() => {
    const instances = mesh.current!;
    const transform = new Object3D();
    transform.scale.setScalar(item.size);
    placed.forEach((entry, index) => {
      if (typeof entry === "number") {
        const pose = giftPose(entry);
        transform.scale.set(pose.width, pose.height, pose.width);
        transform.position.fromArray(pose.position);
        transform.rotation.set(0, pose.rotation, 0);
      } else {
        const slot = slotMap.get(entry.slotId)!;
        transform.position.fromArray(slot.position);
        transform.rotation.set(...slot.rotation);
      }
      transform.updateMatrix();
      instances.setMatrixAt(index, transform.matrix);
    });
    instances.count = placed.length;
    instances.instanceMatrix.needsUpdate = true;
    instances.computeBoundingSphere();
  }, [item, placed]);
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, slots.length]}>
      <bufferGeometry ref={geometry}>
        <primitive object={attributes.position} attach="attributes-position" />
        <primitive object={attributes.color} attach="attributes-color" />
      </bufferGeometry>
      <meshStandardMaterial vertexColors flatShading roughness={0.44} />
    </instancedMesh>
  );
}

// All visible overflow gifts share one inexpensive ground shadow pass.
function GiftShadows({ count }: { count: number }) {
  const mesh = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const shadow = mesh.current!;
    const transform = new Object3D();
    transform.rotation.x = -Math.PI / 2;
    for (let i = 0; i < count; i++) {
      const { position, width } = giftPose(i);
      transform.position.set(position[0], -0.01, position[2]);
      transform.scale.setScalar(width * 0.65);
      transform.updateMatrix();
      shadow.setMatrixAt(i, transform.matrix);
    }
    shadow.count = count;
    shadow.instanceMatrix.needsUpdate = true;
    shadow.computeBoundingSphere();
  }, [count]);
  return (
    <instancedMesh
      ref={mesh}
      args={[undefined, undefined, limits.visibleGifts]}
    >
      <circleGeometry args={[1, 16]} />
      <meshBasicMaterial
        color="#703c27"
        transparent
        opacity={0.13}
        depthWrite={false}
      />
    </instancedMesh>
  );
}

export const Decorations = memo(function Decorations({
  wraps,
  placements,
  giftCount,
}: {
  wraps: Wrap[];
  giftCount: number;
  placements: readonly Placement[];
}) {
  const { visible } = giftLayout(giftCount, placements);
  const boxes = Array.from({ length: visible }, (_, i) => i);
  return (
    <>
      {catalog.map((item) => {
        const placed = placements.filter((p) => p.ornamentId === item.id);
        return placed.length ? (
          <Instances key={item.id} item={item} placed={placed} />
        ) : null;
      })}
      {visible > 0 && <GiftShadows count={visible} />}
      {wraps.map((_, wrap) => {
        const group = boxes.filter((i) => i % wraps.length === wrap);
        return group.length ? (
          <Instances
            key={wrap}
            wrap={wraps[wrap]}
            item={ornament("gift")}
            placed={group}
          />
        ) : null;
      })}
    </>
  );
});

const giftAnchors = Array.from({ length: limits.visibleGifts }, (_, index) => {
  const { position, rotation } = giftPose(index);
  return {
    id: String(index),
    surface: "ground" as const,
    position,
    rotation: [0, rotation, 0] as [number, number, number],
  };
});
// Project the same local anchors as the meshes after OrbitControls updates.
// Move native buttons without a React state update on every drag frame.
export function ProjectSlots({
  layer,
}: {
  layer: RefObject<HTMLDivElement | null>;
}) {
  const invalidate = useThree((s) => s.invalidate);
  useLayoutEffect(() => {
    invalidate();
  });
  const point = useMemo(() => new Vector3(), []);
  useFrame(({ camera, size }) => {
    if (!layer.current) return;
    const elements = layer.current.children;
    camera.updateMatrixWorld();
    const angle = Math.atan2(camera.position.x, camera.position.z);
    for (let i = 0; i < elements.length; i++) {
      const button = elements[i] as HTMLButtonElement;
      if (button.disabled && button.getAttribute("aria-pressed") !== "true") {
        if (button.style.visibility) button.style.removeProperty("visibility");
        continue;
      }
      const slot =
        button.dataset.gift !== undefined
          ? giftAnchors[Number(button.dataset.gift)]
          : button.dataset.slot
            ? slotMap.get(button.dataset.slot)
            : slots[i];
      if (!slot) continue;
      point.fromArray(slot.position).project(camera);
      const visible =
        facesViewer(slot, angle) &&
        Math.abs(point.x) < 0.96 &&
        Math.abs(point.y) < 0.96;
      button.style.setProperty("visibility", visible ? "visible" : "hidden");
      if (visible)
        button.style.setProperty(
          "transform",
          `translate(${((point.x + 1) * size.width) / 2}px,${((1 - point.y) * size.height) / 2}px) translate(-50%,-50%)`,
        );
    }
  });
  return null;
}
