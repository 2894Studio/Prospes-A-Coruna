# Cápsula navideña 2894_ (3D)

A frosted translucent capsule that floats, unscrews, slides out a paper roll and
unrolls it to show the studio's holiday greeting. The same piece is built twice so
the two stacks can be compared:

| | `vanilla/` | `r3f/` |
|---|---|---|
| Stack | Three.js 0.187 via import map (CDN), no build step | React 19 + React Three Fiber 9 + drei 10, Vite |
| Shell material | `MeshPhysicalMaterial` (transmission 0.92, roughness 0.32, `dispersion` 0.3 for chromatic aberration, sky-blue attenuation) | drei `MeshTransmissionMaterial` (chromaticAberration, anisotropicBlur, backside). `?mat=physical` switches to the same material as vanilla |
| Environment | `RoomEnvironment` → PMREM (procedural, offline) | drei `<Environment>` built from `<Lightformer>` strips (procedural studio) |
| Contact shadow | Radial-gradient decal (cheap) | drei `<ContactShadows>` (real depth, follows the halves) |
| Weight | ~0 KB own JS + three from CDN | ~1.2 MB bundle (350 KB gzip) |

`comparison.png` puts both side by side at the same timeline points.

## Run

Vanilla (serve the `holiday-capsule/` folder so `../shared` resolves):

```bash
cd holiday-capsule && python3 -m http.server 8080
```

Then open http://localhost:8080/vanilla/

R3F:

```bash
cd holiday-capsule/r3f && npm install && npm run dev
```

`npm run build` writes a static site to `r3f/dist/` (relative paths, so it can be hosted anywhere).

## URL parameters (both versions)

- `?t=3.5` freezes the timeline at that second (0–6.6), for screenshots or design review.
- `?hdr=<url>` uses a real equirectangular `.hdr` (e.g. a studio HDRI) instead of the procedural studio.
- `?mat=physical` (R3F only) switches the shell to `MeshPhysicalMaterial`.

## How it's built (`shared/`, used by both)

- `greeting.js`: greeting copy and 2894_ brand tokens. **Edit the text here.**
- `capsuleGeometry.js`: procedural half-capsule: body with 28 longitudinal grip ribs, a seam collar and a hemispherical cap.
- `paperShader.js`: the unroll. A vertex shader (injected with `onBeforeCompile`) keeps the strip `[0, p·W]` flat and winds the rest on an Archimedean spiral `r = r0 + b·φ`. The arc length is inverted analytically and the normals are analytic, so the curl lights correctly. The back of the sheet is drawn blank.
- `paperTexture.js`: draws the greeting on a canvas in DM Sans (waits for the font), plus the backdrop and shadow gradients.
- `timeline.js`: every pose is a pure function of `t`: settle → unscrew (counter-rotation) → separate → extract → stand up → unroll → camera dolly.
- `playback.js`: idle / forward / end / rewind state, button labels, screen-reader text, `?t=`, `prefers-reduced-motion` (no float, 2× faster), and a no-WebGL fallback.
- `ui.css`: page chrome (DM Sans, brand palette, soft-cornered button).

Interaction: click the capsule or the "Abrir la cápsula" button. At the end, "Repetir" rewinds to the idle capsule.
