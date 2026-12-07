// Phase timing for the opening sequence. Pure functions of time (seconds),
// so a given t always produces the same pose (used for scrubbing and ?t=).

export const DURATION = 6.6;

export const clamp01 = (v) => Math.min(1, Math.max(0, v));
export const easeInOut = (v) => (v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2);
export const easeOut = (v) => 1 - Math.pow(1 - v, 3);
export const lerp = (a, b, v) => a + (b - a) * v;

/** Normalised, eased progress of a segment [a, b]. */
const seg = (t, a, b, ease = easeInOut) => ease(clamp01((t - a) / (b - a)));

/** Geometry constants shared by both versions (world units). */
export const DIMS = {
  radius: 0.55, // capsule outer radius
  bodyLength: 0.95, // cylinder length of each half (seam to cap start)
  ribs: 28,
  ribDepth: 0.022,
  paperWidth: 2.7, // unroll direction
  paperHeight: 1.5, // roll axis length (fits inside the capsule)
  rollInnerRadius: 0.11,
  paperThickness: 0.018, // spacing between spiral layers
};

/**
 * Pose of every animated part at time t (0 = idle pose, DURATION = reveal).
 */
export function sample(t) {
  const settle = seg(t, 0, 0.9);
  const unscrew = seg(t, 0.3, 1.25);
  const separate = seg(t, 1.0, 1.9);
  const extract = seg(t, 1.7, 3.0);
  const standUp = seg(t, 2.3, 3.3);
  const recede = seg(t, 2.2, 3.4);
  const unroll = seg(t, 3.2, 6.3);
  const camera = seg(t, 2.6, 6.6);

  return {
    settle, // 0..1 blend from idle rotation to horizontal
    halfSpin: unscrew * Math.PI * 1.25, // opposite rotation of each half about its axis
    halfOffset: lerp(0, 1.45, separate) + lerp(0, 0.75, recede), // +/- along X
    halfBack: lerp(0, -1.1, recede), // capsule halves move behind the paper
    halfScale: lerp(1, 0.86, recede),
    paperPos: [0, lerp(0, 0.12, extract), lerp(0, 1.35, extract)],
    paperRotZ: lerp(-Math.PI / 2, 0, standUp), // roll axis: world X -> world Y
    paperSpin: -0.9 * Math.sin(extract * Math.PI), // rolls a little while sliding out, back to 0
    paperYaw: -0.3 * Math.sin(unroll * Math.PI), // turn a little mid-unroll so the curl reads
    shadowOpacity: lerp(0.5, 0.22, recede),
    ringScale: 1 - seg(t, 3.0, 3.4), // retaining rings drop away before unrolling
    unroll,
    cameraZ: lerp(6.6, 5.9, camera),
    cameraY: lerp(0.25, 0.1, camera),
  };
}
