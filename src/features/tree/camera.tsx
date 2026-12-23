import { OrbitControls } from "@react-three/drei/core/OrbitControls.js";
import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, type ComponentRef, type RefObject } from "react";
import { view } from "./config";

export type Orbit = ComponentRef<typeof OrbitControls>;

export function resetView(controls: Orbit) {
  // Flush residual drag momentum before restoring the initial pose.
  const damping = controls.enableDamping;
  controls.autoRotate = false;
  controls.enableDamping = false;
  controls.update();
  controls.target.set(...view.target);
  controls.object.position.set(...view.position);
  controls.update();
  controls.enableDamping = damping;
}

// Drei updates OrbitControls once per rendered frame, before normal frame callbacks.
function syncSpeed(controls: Orbit, delta: number) {
  controls.autoRotateSpeed = 1.35 * 60 * Math.min(delta, 0.05);
}

interface Props {
  orbit: RefObject<Orbit | null>;
  hasPet: boolean;
  hasGifts: boolean;
  spinning: boolean;
  reduced: boolean;
  pause: () => void;
}

export function CameraControls({
  orbit,
  spinning,
  reduced,
  pause,
  hasPet,
  hasGifts,
}: Props) {
  const get = useThree((s) => s.get);
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);

  useLayoutEffect(() => {
    // Leave room beside the skirt or outer gift ring on narrow screens.
    const aspectFloor = hasPet ? (hasGifts ? 1.04 : 0.93) : 0.66;
    // Leave floor space for the paws at the closest point of the front arc.
    const fov = view.fov + (hasGifts ? 4 : 0) + (hasPet ? 5 : 0);
    const { camera } = get();
    if ("fov" in camera) {
      camera.fov =
        (2 *
          Math.atan(
            Math.tan((fov * Math.PI) / 360) *
              Math.max(1, (aspectFloor * size.height) / size.width),
          ) *
          180) /
        Math.PI;
      camera.updateProjectionMatrix();
      invalidate();
    }
  }, [get, size, invalidate, hasGifts, hasPet]);

  useFrame((_, delta) => {
    if (spinning && orbit.current) {
      syncSpeed(orbit.current, delta);
      invalidate();
    }
  }, -2);

  return (
    <OrbitControls
      ref={orbit}
      target={view.target}
      enablePan={false}
      minDistance={view.minDistance}
      maxDistance={view.maxDistance}
      minPolarAngle={1.18}
      maxPolarAngle={1.7}
      enableDamping={!reduced}
      dampingFactor={0.12}
      autoRotate={spinning}
      onStart={pause}
    />
  );
}
