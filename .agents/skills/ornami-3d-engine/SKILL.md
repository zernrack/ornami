---
name: ornami-3d-engine
description: Use whenever implementing or modifying Ornami’s 3D Christmas trees, ornaments, lighting, scene animations, camera controls, or 3D asset loading with Three.js, React Three Fiber, Drei, or glTF/GLB.
---

# Ornami 3D engine

Read AGENTS.md and the installed Next.js guides for the affected rendering boundary. Keep the existing SVG landing page free of WebGL and 3D bundle downloads. Scope scene work to the requested interactive feature.

## Scene boundaries

- Keep routes thin. Put the React Three Fiber canvas, Drei controls and Three.js rendering under the relevant src/features directory. Load the scene on demand from a client component. Keep browser APIs and WebGL initialization out of server rendering and Worker module evaluation.
- Pass a serializable view model of permitted ornament IDs, designs and slot assignments. Keep ownership, persistence, slot reservation and reveal decisions outside rendering. Emit selection and placement intents. Keep sealed content out of scene metadata, textures and assets.
- Define stable attachment slot IDs with tree-local transforms or named model anchors. Resolve picks to these IDs, including instance-to-slot mappings. Preserve assignments across rotation, reordering and reload. Handle missing or occupied slots without silently relocating ornaments.
- Support one-finger rotation and two-finger pinch zoom with bounded distance and angles. Distinguish taps from drags and pinches. Handle gesture cancellation. Confine touch capture to the scene, preserve page scrolling elsewhere and provide keyboard-accessible controls.
- Show an accessible static tree or DOM ornament list when WebGL is unavailable, context recovery fails or a model cannot load. Preserve allowed actions and privacy rules. Respect reduced motion and offer pause for persistent animation.

## Mobile rendering budget

- Reuse geometries, materials and textures. Instance repeated meshes with compatible geometry and material when it reduces draw calls. Keep per-instance transforms and selection IDs aligned.
- Start with modest pixel density, few lights and minimal shadow passes. Prefer baked detail or emissive bulbs over individual dynamic lights. Adjust resolution, effects and detail against measured phone performance.
- Trim unused meshes, animation tracks and texture channels from glTF/GLB. Size textures for actual screen coverage. Compare compressed transfer size, decode cost and GPU memory. Verify decoder files and asset URLs in the Workers preview before adopting compression.
- Render on demand for idle scenes, invalidating during interaction or animation. Use frame deltas, refs and reusable scratch objects for frame updates. Keep React state for meaningful UI transitions. Stop work when hidden.
- Release owned listeners, timers, animation mixers and GPU resources on replacement or unmount. Account for React Three Fiber disposal and Drei loader caches. Keep shared resources alive until their final consumer releases them.

## Validate changes

- Test slot mapping and conflict handling with deterministic fixtures. Exercise tap, drag, pinch, cancellation, viewport rotation, keyboard controls, reduced motion, failed assets and unavailable WebGL.
- Compare cold load, idle and rotation at realistic ornament counts on a representative phone. Record device, viewport, asset bytes, frame times, draw calls and geometry/texture counts across repeated mount cycles. Investigate sustained growth. Distinguish emulation from hardware measurements.
- Follow AGENTS.md checks. Verify Next.js and vinext production builds, hydration and asset loading in the local Workers preview. Preserve existing bindings and keep heavy scene code off the landing route.
