import { Shadow } from "@react-three/drei/core/Shadow.js";

export function Lighting({ rim, shell }: { rim: string; shell: boolean }) {
  return (
    <>
      <hemisphereLight
        args={[
          shell ? "#edffff" : "#fff5df",
          shell ? "#98aebc" : "#b69386",
          1.45,
        ]}
      />
      <directionalLight
        position={[-4, 7, 5]}
        intensity={2.15}
        color="#ffebcd"
      />
      <directionalLight position={[3, 5, -4]} intensity={2.7} color={rim} />
      <Shadow
        scale={[4, 1.9, 1]}
        color="#7b4023"
        colorStop={0.13}
        opacity={0.42}
      />
    </>
  );
}
