import { useThree } from "@react-three/fiber";
import { useImperativeHandle, type RefObject } from "react";
import {
  PerspectiveCamera,
  SRGBColorSpace,
  Vector3,
  WebGLRenderTarget,
} from "three";
import type { PetPortrait } from "./pet";
import { view } from "./config";

export type Capture = RefObject<(() => ImageData) | null>;

// Mounted alongside the procedural meshes, inside the same R3F suspense boundary.
// Render only scene geometry. DOM controls and greeting overlays never enter WebGL.
export function CaptureFrame({
  capture,
  portrait,
}: {
  capture: Capture;
  portrait: PetPortrait;
}) {
  const get = useThree((s) => s.get);
  useImperativeHandle(
    capture,
    () => () => {
      const { gl, scene, camera } = get();
      if (gl.getContext().isContextLost()) throw Error();
      const size = 1080;
      const lens = new PerspectiveCamera(47, 1, view.near, view.far);
      const center = new Vector3(...view.target);
      lens.position
        .copy(camera.position)
        .sub(center)
        .setLength(10.6)
        .add(center);
      lens.lookAt(center);
      const target = new WebGLRenderTarget(size, size, {
        colorSpace: SRGBColorSpace,
      });
      const previous = gl.getRenderTarget();
      const pixels = new Uint8Array(size * size * 4);
      const restore = portrait.current?.();
      try {
        gl.setRenderTarget(target);
        gl.render(scene, lens);
        gl.readRenderTargetPixels(target, 0, 0, size, size, pixels);
      } finally {
        restore?.();
        gl.setRenderTarget(previous);
        target.dispose();
      }
      if (
        gl.getContext().isContextLost() ||
        !pixels.some((value, i) => i % 4 === 3 && value === 255)
      )
        throw Error();
      const image = new ImageData(size, size);
      const stride = size * 4;
      for (let y = 0; y < size; y++)
        image.data.set(
          pixels.subarray(y * stride, (y + 1) * stride),
          (size - y - 1) * stride,
        );
      return image;
    },
    [get, portrait],
  );
  return null;
}
