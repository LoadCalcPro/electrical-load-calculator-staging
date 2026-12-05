# Shared drawing capability registration (staging)

The registry at `one-line/drawing-capabilities.js` is the first **additive** phase of equipment capability inheritance. It does not create new visible controls, alter drawing geometry, modify saved objects, or remove legacy editors.

## Current mapping
- `numbered-note`: component selection, independent colors, opacity, teal selection, highlight, text formatting and rotation, box sizing, fill and hatch.
- `text-leader` / legacy `note`: those capabilities plus endpoints.
- New equipment types: opt in using `register(type,[...capabilities])` only after an adapter is verified. An unknown item has no assumed capability.

## Next integration gates
1. Adapt existing type-specific editors to the central registry's capability checks, retaining old data keys and event handlers.
2. Add canonical render/bind adapters for each capability, backed by the existing `universalDrawingProperties` implementation.
3. Remove duplicated editor code only after adapter parity and save/reopen tests.
4. Run drawing smoke tests plus manual browser tests at multiple zoom levels for notes, leader endpoints, plan symbols and one-line equipment.

Production is untouched. Registration is metadata only; **automatic rendering/inheritance for new equipment is not yet complete**.

## Phase 2 — creation-only equipment defaults (2026-12-05)

The central `add(type, x, y, symbolName)` equipment constructor now reads the registry's `defaultsForNewEquipment(type)` once, when building a **new** item. This applies a black equipment outline, transparent fill and solid outline pattern to newly created equipment, including Disconnect, without adding duplicate palette controls. It retains the existing independent property fields and editing handlers. It does not run during save/load, rendering, paste, or duplication and does not migrate existing saved drawings.

Electrical conductor coloring and specialized geometry remain separate. Full per-component formatting integration and manual browser/save-reopen/print verification remain pending; do not treat this as a production release.
