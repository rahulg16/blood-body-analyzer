# 3D Body Model Assets (Plan 07)

This folder holds the licensed, optimized anatomy GLB asset(s) used by the
realistic body map (`src/features/body-map/`). **No unlicensed assets. No
invented license/attribution info.** Do not commit or add a binary asset unless
its license is unambiguous and recorded here.

## Status (Task 1)

- Asset contract: **defined below** (this file).
- Licensed GLB binary in this folder: **NOT added**.
- Reason: no single, clearly suitable, integrated realistic full-body GLB
  (shell + skeleton + organs + arterial/venous vessels, with stable node names
  for our mapping) was downloaded/optimized in this environment. See **Candidate
  sources** and **Blocking decision**. Task 2/3 can code against the node
  contract below once an asset is placed.

## Required asset files (expected)

Place one of these layouts in `public/models/`:

**Preferred (single file):**
- `human-body.glb` — full scene containing shell, skeleton, organs, and
  vascular layers as named nodes/meshes.

**Accepted (split, if easier to optimize/layer):**
- `human-body-shell.glb` (semi-transparent skin/shell)
- `human-body-skeleton.glb`
- `human-body-organs.glb`
- `human-body-vascular.glb` (arteries + veins)

The loader contract (Task 2) should prefer `human-body.glb` and fall back to
split files only if the implementation explicitly supports it. Until an asset is
chosen, implement against the single-file path `public/models/human-body.glb`.

## Node naming contract (GLB scene graph)

The renderer maps GLB node/mesh names to app body systems (`BodyPartId` in
`src/types/body.ts`: `heart | liver | kidneys | thyroid | blood | metabolic`).
Names are matched case-insensitively; prefer the canonical names below.

### Organ / region nodes (pickable, status-colored)

| Canonical node name | BodyPartId   | Visual role | Notes |
|---|---|---|---|
| `heart`             | `heart`      | organ       | Heart muscle/chambers. |
| `liver`             | `liver`      | organ       | Liver. |
| `kidneys_left`      | `kidneys`    | organ       | Left kidney; may also use `kidney_left`. |
| `kidneys_right`     | `kidneys`    | organ       | Right kidney; may also use `kidney_right`. |
| `thyroid`           | `thyroid`    | organ       | Thyroid gland (neck); alias `thyroid_gland`. |
| `pancreas_or_gut_region` | `metabolic` | organ/region | Pancreas/upper-gut region highlight. **Label in UI as "related metabolic system" (educational), not a disease location.** |

Acceptable aliases (normalize in `nodeMap.ts`): `kidney_l/r`, `left_kidney`,
`right_kidney`, `pancreas`, `gut_region`, `metabolic_region`.

### Vascular nodes (blood-flow animation / blood system context)

| Canonical node name | Maps to / role | Visual role |
|---|---|---|
| `arteries`          | `blood` system context; arterial flow material | vessel-arterial |
| `veins`             | `blood` system context; venous flow material   | vessel-venous |

If the model uses many vessel meshes, group them under parent nodes named
`arteries` and `veins` (or prefix names `artery_*` / `vein_*`). The blood-flow
shader (Task 4) is applied to arterial/venous meshes only.

### Structural / context nodes (non-pickable layers)

| Canonical node name | Visual role | Notes |
|---|---|---|
| `skeleton`          | skeleton    | Bone layer; toggleable, low-emphasis material. |
| `shell`             | shell       | Skin/body shell; semi-transparent, toggleable. |
| `body_shell` / `skin` | shell     | Accepted aliases. |

Nodes not matching the map render as neutral context (no status color, not
pickable) unless explicitly mapped.

## Node-to-system map (authoritative for implementation)

This mirrors the app's existing systems (see `src/domain/body/bodySystems.ts`):

- `heart` -> heart/cardiovascular markers.
- `liver` -> liver markers.
- `kidneys_left` + `kidneys_right` -> kidney markers (one system, two meshes).
- `thyroid` -> thyroid markers.
- `arteries` + `veins` (+ optional whole-body vessel context) -> `blood` system.
- `pancreas_or_gut_region` -> `metabolic` system (educational/related region).

`blood` is a whole-body/vascular system: it has no single organ mesh; selection
may focus vascular layer / a representative anchor point. `metabolic` must never
be presented as a precise disease location.

## Optimization / performance targets

Target a mobile-safe asset (realistic but lightweight):

- Format: glTF 2.0 binary (`.glb`), Y-up, meters.
- Compression: Draco (Meshopt acceptable). Document which was used.
- File budget: aim **<= 5 MB** total for the loaded GLB set (hard ceiling 10 MB);
  prefer <= 2–3 MB for the primary `human-body.glb`.
- Textures: max 1024x1024 (prefer 512x512) for any baked textures; prefer
  flat/PBR material colors over large photo textures for organs/vessels.
- Geometry: prune unused nodes/animations/morph targets; merge non-pickable
  meshes where safe; keep pickable organ meshes separate.
- Draw calls/materials: keep low (rough guide <= ~30 draw calls for the whole
  scene). No runtime animation clips required (blood flow is shader-driven).
- Transforms: apply transforms; consistent scale/orientation; model centered near
  origin with feet-to-head aligned to +Y (or document offset).
- Verification: loads in `<model-viewer>` / glTF viewer and in R3F `useGLTF`;
  no missing buffers/textures; license recorded.

Suggested tooling (dev-only, not app runtime): `gltf-transform` (prune, dedup,
draco, resize, weld), Blender for node renaming/export.

## Licensing / attribution checklist (required before adding a binary)

For every asset added, record:
- [ ] Source name + exact URL (page where the file was obtained).
- [ ] Author/creator (as stated by source).
- [ ] License name + version + URL (e.g. CC0 1.0, CC BY 4.0, CC BY-SA 4.0).
- [ ] Whether attribution is required; exact attribution text if required.
- [ ] Whether ShareAlike applies (CC BY-SA) and the implication (derivatives must
  remain under the same license; note compatibility with project distribution).
- [ ] Whether the asset was modified (renamed nodes, decimated, recolored,
  merged). List modifications.
- [ ] Date accessed/verified.
- [ ] Confirmation the license covers the specific downloaded file (not just the
  page text) and allows redistribution in this repo.

Do **not** add assets with unclear, non-commercial-only, or unverifiable
licenses. Do **not** invent missing license details.

## Candidate sources (identified; NOT downloaded)

These were identified as license-visible candidates during Task 1 research.
They are **candidates only** — verify the specific file license at download time
before adding any binary.

### 1) Mint.gg anatomical organ models (CC0) — partial organ candidates

- Source: https://mint.gg/free-3d-anatomy-models and
  https://mint.gg/free-3d-organ-models (individual model pages linked below).
- License shown on pages: **CC0 1.0 Universal** ("no account, no attribution,
  commercial use allowed"). License URL: https://creativecommons.org/publicdomain/zero/1.0/
- Relevant individual GLB downloads (each a single-organ model, GLB available):
  - Heart: https://mint.gg/free-3d-models/anatomical-human-heart (CC0, ~1.8 MB GLB, 18,534 tris)
  - Liver: https://mint.gg/free-3d-models/anatomical-human-liver (CC0, ~1.2 MB, 19,786 tris)
  - Kidney: https://mint.gg/free-3d-models/anatomical-human-kidney (CC0, ~1.2 MB, 18,860 tris)
  - Thyroid gland: https://mint.gg/free-3d-models/anatomical-thyroid-gland (CC0, ~1.7 MB, 19,856 tris)
  - Heart+lungs (context): https://mint.gg/free-3d-models/human-heart-and-lungs-model (CC0, ~1.3 MB)
- Also available under the same CC0 library:
  `https://mint.gg/free-3d-models/anatomical-human-skeleton` (2.4 MB) and
  `https://mint.gg/free-3d-models/collection/human-anatomy` (229 CC0 GLBs).
- Fit: covers heart/liver/kidney/thyroid/skeleton as separate CC0 GLBs.
  **Missing**: an integrated full-body shell, standalone arterial/venous tree,
  pancreas/gut metabolic region, and consistent real-world scale/orientation
  across models. Would require manual assembly, normalization, node renaming,
  and vessel/shell sourcing — non-trivial and risk of inconsistent anatomy.
- Accuracy caveat: the Mint heart page itself documents anatomical errors (two
  superior venae cavae, missing right pulmonary artery/veins, aorta ending at
  the arch) and all textures/mesh are one object. Verify any organ asset's
  anatomical suitability before educational use.
- Recommendation: usable only as **fallback building blocks** if a full-body
  integrated model cannot be sourced; requires explicit assembly + license
  re-verification per file.

### 2) Grab3D anatomy models (CC0) — partial organ candidates

- Source: https://grab3d.com/models/anatomy (per-model pages).
- License shown on model pages: **CC0 1.0 / public domain** (e.g. Human Heart:
  https://grab3d.com/models/anatomy/human-heart, "Free under CC0 for personal
  and commercial use, no attribution").
- Examples: Human Heart (high detail), Human Liver, Human Kidney, Human Lungs.
- Fit/caveats: similar to Mint — individual organs, not an integrated
  shell+skeleton+vascular+organs scene. Some "High Detail" files are large (e.g.
  heart GLB ~26 MB) and would need strong decimation/optimization to meet budget.
  Verify per-file license on the actual download page before use.

### 3) Z-Anatomy (CC BY-SA 4.0) — full-body integrated candidate (license obligations)

- Source/project: https://www.z-anatomy.com/
- Repository: https://github.com/Z-Anatomy/Models-of-human-anatomy
- Android/web reference: https://www.3dart.it/en/free-3d-anatomy-3
- License: **CC BY-SA 4.0** for the 3D models (per repo README / project site).
  License URL: https://creativecommons.org/licenses/by-sa/4.0/
- Attribution required (exact upstream text in the repo `Readme.md`):
  - `"BodyParts3D - The Database Center for Life Science - CC-BY-SA 2.1 Japan"`
    (https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html)
  - `"Z-Anatomy - The libre 3D atlas of anatomy - CC-BY-SA 4.0"`
  - Additional adapted/included upstream parts listed by Z-Anatomy:
    `"Brainder"` and `"White matter"` (University of Washington),
    `"Cranial Nerves and Foramina - by University of Dundee, CAHID - CC-BY 4.0"`,
    and **non-commercial parts that must be excluded**:
    `"Anatomy of the Inner Ear - by University of Dundee School of Medicine - CC-BY-NC-SA 4.0"`
    and `"Kidney - by Lissie Cowley - CC-BY-NC 4.0"`.
  - Definitions: `"Wikipedia - CC-BY-SA 3.0"`; authors: Kousaku Okubo
    (BodyParts3D), Gauthier Kervyn (Z-Anatomy design/3D/anatomy),
    Marcin Zielinski (Blender add-on), Lluis Vinent (Unity development).
  - See also https://anatomy.arjuntech.id/credits.html for a concrete
    attribution example from a Z-Anatomy-derived web app.
- ShareAlike: **yes** — any redistributed derivative model must remain CC BY-SA.
  This is a licensing/distribution decision for the project owner (not a blocker
  to technical use, but must be consciously accepted).
- Fit: best match for "realistic full-body" with skeleton, organs, vessels,
  nerves as separate layers; supports naming/grouping. **But** the source is a
  large Blender/asset package (hundreds of MB in source form); exporting a
  web-safe GLB requires Blender + gltf-transform pipeline, node renaming to our
  contract, removal of any non-commercial-restricted subparts, and size
  optimization. Not safely downloadable/convertible to a verified final GLB in
  this environment.
- Recommendation: **strongest technical candidate** if CC BY-SA is acceptable.
  Requires a deliberate asset-prep step (export, prune, rename nodes, optimize,
  record exact attribution/modifications).

### 4) Innerscene Heart (CC0) — single-organ reference only

- Source: https://www.innerscene.com/tools/library/3d-parts/heart-e9f72b0e
- License shown: **Public domain (CC0)**. Not a full-body asset; single heart only.

## Blocking decision / what is needed

**BLOCKED (asset binary) / NEEDS_CONTEXT (license + selection decision):** a
realistic, integrated GLB that satisfies this task cannot be safely added now.

To unblock Task 1 completion (asset actually present), a human must provide one of:

1. **A pre-made GLB** (or split GLBs) that meets the node contract above, with
   its source URL + license + attribution text recorded (fill the checklist).
2. **A decision to use Z-Anatomy (CC BY-SA 4.0)**, accepting ShareAlike
   obligations, plus an exported/optimized GLB (or approval to run an asset-prep
   pipeline) with the attribution checklist completed and non-commercial
   subparts excluded.
3. **Approval to assemble CC0 organs** (Mint/Grab3D) into a composed scene, and
   direction on the missing pieces (body shell, skeleton, arteries/veins,
   pancreas/gut region) with licensed sources for each.

Until then, do not guess: keep this folder free of binaries with uncertain
provenance. Task 2 should implement the loader/mapping against this contract and
fail gracefully when `public/models/human-body.glb` is absent (WebGL/model-load
failure must keep report/results usable per global constraints).
