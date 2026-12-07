// Procedural geometry for one capsule half: cylindrical body with longitudinal
// grip ribs, a slightly raised collar at the seam, and a hemispherical cap.
// Axis is +X, the seam is at x = 0. Returns raw arrays (no three import) so
// both versions can wrap them in a BufferGeometry and call computeVertexNormals.
import { DIMS } from './timeline.js';

const smoothstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function capsuleHalfData({
  radius = DIMS.radius,
  bodyLength = DIMS.bodyLength,
  ribs = DIMS.ribs,
  ribDepth = DIMS.ribDepth,
  radial = ribs * 8,
  bodyRows = 90,
  capRows = 44,
} = {}) {
  // Profile: list of [x, baseRadius, ribWeight]
  const profile = [];
  for (let i = 0; i <= bodyRows; i++) {
    const x = (i / bodyRows) * bodyLength;
    // Collar: a thin raised band right at the seam (reads as the screw lip).
    const collar = 0.012 * (1 - smoothstep(0.035, 0.06, x));
    // Ribs fade in after the collar and out before the cap.
    const w = smoothstep(0.09, 0.16, x) * (1 - smoothstep(bodyLength - 0.12, bodyLength - 0.02, x));
    profile.push([x, radius + collar, w]);
  }
  for (let i = 1; i <= capRows; i++) {
    const a = (i / capRows) * (Math.PI / 2);
    profile.push([bodyLength + radius * Math.sin(a), radius * Math.cos(a), 0]);
  }

  const rows = profile.length;
  const positions = new Float32Array(rows * radial * 3);
  let p = 0;
  for (const [x, r, w] of profile) {
    for (let j = 0; j < radial; j++) {
      const th = (j / radial) * Math.PI * 2;
      // Rounded rib profile: flat valleys, soft crests.
      const rib = Math.pow(0.5 + 0.5 * Math.cos(th * ribs), 2.5);
      const rr = r + ribDepth * w * (rib - 0.5);
      positions[p++] = x;
      positions[p++] = rr * Math.cos(th);
      positions[p++] = rr * Math.sin(th);
    }
  }

  const indices = [];
  for (let i = 0; i < rows - 1; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * radial + j;
      const b = i * radial + ((j + 1) % radial);
      const c = (i + 1) * radial + j;
      const d = (i + 1) * radial + ((j + 1) % radial);
      indices.push(a, b, c, b, d, c); // outward-facing winding
    }
  }
  return { positions, indices };
}
