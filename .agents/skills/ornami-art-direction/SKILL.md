---
name: ornami-art-direction
description: Use whenever creating or modifying Ornami visual designs, landing pages, tree themes, ornament assets, illustrations, animations, celebration experiences, or the visual styling of exported social cards.
---

# Ornami art direction

## Start from the product

Before proposing visual changes, read AGENTS.md, src/app/globals.css, components.json, the relevant src/components/ui primitives and the current feature. Inspect public/parol.svg and the landing tree for the established silhouette, proportions and palette. Use the current implementation as the source of truth.

Preserve the semantic Tailwind tokens, shadcn components, spacing, radii and typography. The current identity pairs ivory backgrounds and pine text with Christmas red actions and restrained gold accents. Use the Georgia heading stack for expressive titles and the Avenir Next sans stack for controls and supporting copy. Preserve recognizable fallbacks in exports. Avoid parallel palettes or type systems.

## Design for a Filipino Christmas

Choose the feeling for the moment first. A warm welcome, playful ornament choice, quiet anticipation and sentimental opening each call for a different emphasis. Give the eye one focal point. Use crafted details and generous space to feel premium and approachable. Avoid enterprise dashboard layouts, excessive gradients, decorative badges and explanatory clutter.

Choose references that serve the moment. A parol can crown the tree, capiz shell panels can soften lantern light, and an aginaldo envelope can hold a sealed greeting. Bibingka and puto bumbong can become paired ornaments for a Noche Buena theme. Keep familiar forms legible at phone size. Let these details carry the story without requiring a paragraph of explanation.

## Keep scenes and exports coherent

- Prefer original stylized low-poly or handcrafted-looking 3D assets. Use original or appropriately licensed artwork, fonts and models. Check redistribution and export rights and preserve required attribution.
- Compare new ornaments alongside existing pieces at the same camera distance. Match hanging point, relative size, proportions, bevels, surface roughness, light direction and warmth. Keep silhouettes distinct against foliage.
- Favor a single meaningful motion, such as an envelope gently unfolding. Preserve an equally clear still state for reduced motion. Provide pause for continuous movement and avoid making interaction wait for decoration.
- Keep the SVG landing experience lightweight. For 3D scenes, use shared materials, modest texture sizes and restrained lighting. Compare frame time and memory on phones before adding effects. Reduce secondary detail before sacrificing the focal silhouette.
- Compare app screens with story, square and link-preview exports side by side. Maintain the parol mark, hierarchy, typography, colors and recognizable tree composition across crops.

## Prototype and review

Use Kunchen Lavish when available for significant visual prototypes and review. Match the live design system and use public or synthetic content. Compare the proposed state with the current experience at mobile size first. If Lavish is unavailable, review local renders and state that limitation.

Check narrow phones, larger screens, long names, readable type, touch spacing, visible focus and contrast over the actual background. Check both motion settings and verify that color alone never communicates a locked or opened state. Report which views and devices were inspected and any visual or performance tradeoffs.
