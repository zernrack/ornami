import { Shadow } from "@react-three/drei/core/Shadow.js";

export function Lighting() {
  return (
    <>
      <hemisphereLight args={["#fff5df", "#b69386", 1.45]} />
      <directionalLight
        position={[-4, 7, 5]}
        intensity={2.15}
        color="#ffebcd"
      />
      <directionalLight position={[3, 5, -4]} intensity={2.7} color="#ffda92" />
      <Shadow
        scale={[4, 1.9, 1]}
        color="#7b4023"
        colorStop={0.13}
        opacity={0.42}
      />
    </>
  );
}
