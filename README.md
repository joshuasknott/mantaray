# ![Mantaray — Giant manta · Interactive anatomy](.github/readme-cover.svg)

Turn a giant manta ray over, zoom in and select a structure to see how it fits. **Dissect** separates the fins, head, surfaces and tail. **Reassemble** brings the animal back together.

This browser study uses TypeScript, Three.js and Vite.

[Run](#run) · [Interaction](#interaction) · [Anatomy and accuracy](#anatomy-and-accuracy) · [Standalone version](#standalone-version)

## Run

Requires Node.js 22.12+ (or a supported newer version).

```sh
npm ci
npm run dev
```

```sh
npm run build
npm run preview
```

`dist/` can be served by any static host. No account, API key, backend, tracking, or paid dependency is required.

## Interaction

Choose **Guided tour** to follow water from the cephalic fins through the mouth to the gill slits. Drag or zoom at any stop. Use **Back** and **Next**, or the left and right arrows with a tour button focused. **Finish**, **Exit tour** and Escape return to your previous camera, selection and playback state.

- Drag to rotate; wheel or pinch to zoom.
- Click geometry or a hotspot to inspect a structure.
- Dissect / Reassemble smoothly separates or reunites anatomical regions.
- Isolate part hides other structures and frames the selection.
- Other side rotates to the opposite surface.
- Pause stops swimming; dissection holds the specimen still.
- With the canvas focused, arrow keys rotate and + / − zoom.
- Hotspots and all controls support keyboard navigation. Escape closes the selection.
- The OS reduced-motion setting disables automatic swimming and camera transitions.

## Anatomy and accuracy

This is an original, reference-informed **educational reconstruction**, not a measured scan or veterinary atlas. The exterior includes terminal mouth, rolled cephalic fins, paired pectoral fins, five pairs of ventral gill slits, eyes, dorsal fin and tail. Individual markings vary.

Dissection is an **exploded arrangement of anatomical regions**, not a simulation of surgical cuts. The cartilaginous framework is schematic. Internal organs, small skeletal elements and filter microstructures are not reconstructed. Skin partitions and offsets are presentation choices rather than natural detachable boundaries. The selected dimensions are illustrative.

Sources:

- [NOAA Fisheries — Giant manta ray](https://www.fisheries.noaa.gov/species/giant-manta-ray)
- [Manta Trust — Mobulid behavioural ecology](https://www.mantatrust.org/mobulid-behavioural-ecology)
- [Save Our Seas Foundation — Manta rays](https://saveourseas.com/worldofsharks/manta-rays)

Interaction inspiration: [Elvis / @omarsar0's anatomy explorer demonstration](https://x.com/omarsar0/status/2097353640792985816). No assets or code were copied from that demonstration.

## Architecture

- `src/model.ts`: continuous surface geometry, anatomical structures, material generation, fin deformation and exploded component transforms.
- `src/data.ts`: anatomy descriptions and reference links, independent of rendering.
- `src/main.ts`: scene, camera transitions, selection, isolation, picking and accessible controls.
- `src/style.css`: responsive minimal interface.

For a future species, provide a model exposing the same component operations and its anatomy data. Keep species-specific geometry and motion in the model module.

## Verification

```sh
npm run build
npm run build:standalone
npx playwright install chromium
npm run test:e2e
```

The end-to-end suite checks dissection/reassembly, selection, isolation, keyboard controls, reduced motion and mobile layout. It also checks tour navigation, camera restoration and the standalone HTML loaded offline. Build uses TypeScript strict mode.

## Standalone version

`npm run build:standalone` produces `standalone/Mantaray.html`, with scripts, textures and fonts embedded. Open that file directly in a modern browser. It requires no network connection for the model; reference links open their respective websites.

The dermal texture is AI-generated artistic surface detail. See `src/assets/README.md` for provenance. Fonts are distributed under their upstream SIL Open Font License; dependencies retain their own licenses.
