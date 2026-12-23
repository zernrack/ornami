import { useFrame, useThree } from "@react-three/fiber";
import { memo, useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import {
  BufferGeometry,
  ConeGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from "three";
import type { Companion } from "./themes";
import {
  duration,
  trail,
  petKinds,
  walkProgress,
  type Activity,
  type Kind,
} from "./pet-motion";
import { paintedModel } from "./painted-model";

export type PetPortrait = RefObject<(() => () => void) | null>;

// A seated caramel dog with one folded ear, or a blue-grey tuxedo cat.
// Model origin is between the paws. The scarf and bell share the coat buffer.
function buildPet(kind: Kind) {
  const cat = kind === "puspin";
  const material = new MeshStandardMaterial({
    vertexColors: true,
    flatShading: true,
    roughness: 0.86,
  });
  const root = new Group();
  const body = new Group();
  root.add(body);
  const parts: Mesh[] = [];
  let batch = paintedModel();
  // Bake each rigid part around its joint, sharing one material for the whole pet.
  function joint(parent: Group | Mesh, x = 0, y = 0, z = 0) {
    const { position, color } = batch.attributes();
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", position);
    geometry.setAttribute("color", color);
    geometry.translate(-x, -y, -z);
    geometry.computeVertexNormals();
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    parts.push(mesh);
    batch = paintedModel();
    return mesh;
  }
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
    batch.part(
      new SphereGeometry(1, 10, 6).scale(w, h, d).rotateZ(tilt),
      color,
      x,
      y,
      z,
    );
  }
  oval("#b78052", 0, 0, 0, 0.47, 0.027, 0.34);
  joint(root);
  // Curled tail peeking out beside the haunch.
  batch.part(
    new TorusGeometry(0.18, 0.065, 5, 14, Math.PI * 1.3).rotateZ(-2.05),
    coat,
    0.34,
    0.31,
    -0.12,
  );
  oval(cream, 0.266, 0.473, -0.12, 0.072, 0.073, 0.071);
  const tail = joint(body, 0.16, 0.28, -0.12);
  oval(coat, 0, 0.36, -0.035, 0.287, 0.38, 0.254);
  oval(cream, 0, 0.4, 0.153, 0.175, 0.248, 0.116);
  const torso = joint(body, 0, 0.36, 0);
  const legs: Mesh[] = [];
  for (const front of [true, false]) {
    for (const side of [-1, 1]) {
      const x = side * (front ? 0.125 : 0.175);
      const z = front ? 0.19 : -0.15;
      oval(coat, x, 0.235, z, front ? 0.09 : 0.123, 0.2, 0.106);
      oval(cream, x, 0.079, z + 0.035, 0.1, 0.076, 0.12);
      legs.push(joint(body, x, 0.405, z));
    }
  }
  const neck = new Group();
  body.add(neck);
  neck.position.y = 0.604;
  const face = new Group();
  face.position.y = -0.604;
  neck.add(face);
  oval(scarf, 0, 0.604, 0, 0.301, 0.104, 0.28);
  oval(scarf, 0.17, 0.487, 0.205, 0.08, 0.18, 0.049, 0.44);
  oval("#ffbc32", 0, 0.548, 0.282, 0.069, 0.074, 0.05);
  oval(coat, 0, 0.923, 0.02, 0.392, 0.342, 0.33);
  joint(face);
  const ears: Mesh[] = [];
  for (const s of [-1, 1]) {
    if (!cat && s === 1) {
      oval(dark, 0.35, 1.016, 0.048, 0.139, 0.222, 0.105, 0.27);
    } else {
      const tilt = -s * (cat ? 0.26 : 0.49);
      batch.part(
        new ConeGeometry(0.175, 0.378, 6).rotateZ(tilt),
        dark,
        s * 0.256,
        1.19,
        0,
      );
      batch.part(
        new ConeGeometry(0.104, 0.223, 6).rotateZ(tilt),
        "#ee937c",
        s * 0.26,
        1.204,
        0.07,
      );
    }
    ears.push(joint(face, s * 0.26, 1.06, 0));
  }
  for (const s of [-1, 1]) {
    if (!cat && s === -1)
      oval(dark, -0.18, 0.965, 0.258, 0.144, 0.166, 0.065, -0.29);
    oval(cream, s * 0.068, 0.821, 0.316, 0.125, 0.106, 0.095);
  }
  joint(face);
  for (const s of [-1, 1]) {
    oval(ink, s * 0.16, 0.944, 0.323, 0.054, 0.068, 0.035);
    oval("#ffffff", s * 0.16 - 0.014, 0.967, 0.354, 0.017, 0.018, 0.01);
  }
  const eyes = joint(face, 0, 0.944, 0);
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
  }
  joint(face);
  if (!cat) oval("#f97370", 0, 0.748, 0.356, 0.058, 0.079, 0.039);
  const tongue = cat ? null : joint(face, 0, 0.78, 0.356);

  function pose(
    side: number,
    radius: number,
    activity: Activity,
    progress: number,
  ) {
    const time = progress * duration(kind, activity);
    const path = trail(side, radius, activity === "walk" ? progress : 0);
    const pulse = Math.sin(progress * Math.PI) ** 2;
    const play = activity === "play" ? pulse : 0;
    const asleep = activity === "sleep" ? Math.min(1, pulse * 3) : 0;
    const look = activity === "look" ? pulse : 0;
    const stretch = cat ? play : 0;
    const phase = (path.distance * 2 * Math.PI) / (cat ? 0.76 : 0.94);
    const walk = path.stride;
    const stand = walk + stretch;
    const breath = pulse * Math.sin(time * 4);
    root.position.set(path.x, 0, path.z);
    root.rotation.y = path.yaw;
    body.position.y =
      (cat ? 0 : play * 0.26 * Math.abs(Math.sin(time * 6))) +
      walk * 0.028 * Math.sin(phase * 2) ** 2;
    torso.scale.set(1, 1 + 0.03 * breath - 0.32 * asleep, 1 + stand * 0.64);
    torso.position.y = 0.36 + 0.067 * walk - 0.1 * asleep;
    torso.rotation.x = stretch * 0.38;
    neck.position.set(
      0,
      0.604 + 0.015 * breath - 0.24 * asleep - 0.18 * stretch,
      0.23 * stand + 0.1 * asleep,
    );
    neck.rotation.set(
      0.18 * walk +
        0.38 * look * Math.sin(time * 5) ** 2 +
        0.29 * asleep +
        0.14 * stretch,
      -side * 0.43 * look,
      side * (0.24 * look + 0.32 * asleep + 0.1 * play),
    );
    eyes.scale.y =
      1 - 0.94 * Math.max(asleep, Math.max(0, 1 - Math.abs(time - 0.65) * 9));
    ears[0].rotation.z = (cat ? 0.24 : 0.1) * pulse * Math.sin(time * 13);
    ears[1].rotation.z = -0.14 * pulse * Math.sin(time * 10);
    if (tongue) tongue.scale.y = 1 + 0.32 * pulse * Math.sin(time * 12);
    tail.position.z = -0.12 - 0.22 * stand;
    tail.rotation.y =
      pulse * (cat ? 0.42 : 0.85) * Math.sin(time * (cat ? 3 : 11));
    tail.rotation.z = 0.48 * stand + 0.16 * breath;
    for (const [i, leg] of legs.entries()) {
      const front = i < 2;
      const step =
        phase + (i === 0 || i === 3 ? 0 : Math.PI) + (cat && !front ? 0.75 : 0);
      leg.rotation.x =
        walk * 0.61 * Math.sin(step) - (front ? stretch * 0.65 : 0);
      leg.position.z = (front ? 0.19 : -0.15) + (front ? 0.115 : -0.14) * stand;
      leg.scale.y =
        1 - 0.18 * walk * Math.max(0, Math.cos(step)) - 0.43 * asleep;
      leg.position.y = 0.405 - 0.175 * asleep;
    }
  }
  return {
    root,
    pose,
    dispose() {
      for (const mesh of parts) mesh.geometry.dispose();
      material.dispose();
    },
  };
}

export const Pet = memo(function Pet({
  kind,
  labels,
  gifts,
  reduced,
  portrait,
  play,
}: {
  kind: Exclude<Companion, "none">;
  labels: RefObject<HTMLDivElement | null>;
  gifts: boolean;
  reduced: boolean;
  portrait: PetPortrait;
  play: RefObject<(() => void) | null>;
}) {
  const pets = useMemo(
    () =>
      petKinds(kind).map((species) => ({
        species,
        model: buildPet(species),
        point: new Vector3(),
      })),
    [kind],
  );
  const anchor = useRef<Group>(null);
  const invalidate = useThree((s) => s.invalidate);
  const canvas = useThree((s) => s.gl.domElement);
  useLayoutEffect(
    () => () => pets.forEach((pet) => pet.model.dispose()),
    [pets],
  );
  useFrame(({ camera, size }) => {
    anchor.current!.rotation.y = Math.atan2(
      camera.position.x,
      camera.position.z,
    );
    // Project the tags without re-rendering React. Hide them behind the trunk.
    for (const [i, { model, point, species }] of pets.entries()) {
      const tag = labels.current?.children[i] as HTMLElement | undefined;
      if (!tag) continue;
      const { x, z } = model.root.position;
      point.set(x, species === "aspin" ? 1.57 : 1.34, z);
      anchor.current!.localToWorld(point).project(camera);
      const left = ((1 + point.x) * size.width) / 2;
      const top = ((1 - point.y) * size.height) / 2;
      tag.hidden =
        (z < 0 && Math.abs(x) < 1.65) ||
        Math.abs(point.x) > 1 ||
        top < 20 ||
        top > size.height;
      tag.style.transform = `translate(${Math.min(size.width - 26, Math.max(26, left))}px,${top}px) translate(-50%,-100%)`;
    }
  });
  useLayoutEffect(() => {
    const radius = gifts ? 3.29 : 2.61;
    let side = 1;
    let activity: Activity = "walk";
    let progress = 0;
    let timer: number;
    let visible = true;
    let last = performance.now();
    let crossings = 0;
    let waiting = false;
    let queued = false;
    let catRest: Activity = "look";
    const paint = () => {
      for (const [i, { model, species }] of pets.entries()) {
        const motion = i && activity === "sleep" ? catRest : activity;
        const t =
          kind === "both" && activity === "walk"
            ? walkProgress(species, progress)
            : progress;
        model.pose(i ? -side : side, radius, motion, t);
      }
    };
    portrait.current = () => {
      pets.forEach(({ model }, i) => model.pose(i ? -1 : 1, radius, "look", 0));
      return paint;
    };
    function tick() {
      if (!visible || document.hidden || reduced) return;
      const now = performance.now();
      progress = Math.min(
        1,
        progress +
          Math.min(100, now - last) /
            (duration(kind === "both" ? "puspin" : kind, activity) * 1000),
      );
      last = now;
      paint();
      invalidate();
      if (progress < 1) {
        timer = window.setTimeout(tick, 1000 / 24);
        return;
      }
      const arrived = activity === "walk";
      if (arrived) {
        side *= -1;
        crossings++;
      }
      if (queued) {
        queued = false;
        start("play");
        return;
      }
      activity = "look";
      progress = 0;
      waiting = true;
      // Keep the first round trip predictable. Occasionally nap on later laps.
      const nap = crossings > 1 && Math.random() < 0.3;
      catRest = Math.random() < 0.5 ? "look" : "sleep";
      timer = window.setTimeout(
        () => start(arrived ? (nap ? "sleep" : "look") : "walk"),
        1000 + Math.random() * 500,
      );
    }
    function start(next: Activity) {
      clearTimeout(timer);
      waiting = false;
      activity = next;
      progress = 0;
      last = performance.now();
      tick();
    }
    function resume() {
      clearTimeout(timer);
      last = performance.now();
      if (!document.hidden && visible) {
        if (waiting) start("look");
        else tick();
      }
    }
    play.current = () => {
      if (reduced || activity === "play") return;
      if (activity === "walk") queued = true;
      else start("play");
    };
    paint();
    invalidate();
    if (!reduced) tick();
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      resume();
    });
    observer.observe(canvas);
    document.addEventListener("visibilitychange", resume);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
      document.removeEventListener("visibilitychange", resume);
      portrait.current = null;
      play.current = null;
    };
  }, [canvas, pets, gifts, invalidate, kind, portrait, play, reduced]);

  return (
    <group ref={anchor}>
      {pets.map(({ species, model }) => (
        <primitive
          key={species}
          object={model.root}
          scale={species === "puspin" ? 0.87 : 0.96}
          onClick={(event: { delta: number }) => {
            if (event.delta < 6) play.current?.();
          }}
        />
      ))}
    </group>
  );
});
