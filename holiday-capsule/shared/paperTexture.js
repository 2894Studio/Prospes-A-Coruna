// Draws the greeting on a 2D canvas. Each version wraps the canvas in its own
// THREE.CanvasTexture (this module deliberately does not import three).
import { GREETING, PALETTE, FONT_FAMILY } from './greeting.js';

/** Wait until DM Sans is ready so the canvas does not fall back to another font. */
export async function loadBrandFont() {
  if (!document.fonts) return;
  try {
    await Promise.all(
      ['300', '400', '500', '700'].map((w) => document.fonts.load(`${w} 64px "DM Sans"`)),
    );
  } catch {
    /* fall back silently */
  }
}

/**
 * @param {number} aspect paper width / height
 * @param {number} width canvas width in px
 */
export function drawPaperCanvas(aspect, width = 2048) {
  const w = width;
  const h = Math.round(width / aspect);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');

  // Paper: cloud white with a very faint fibre noise so it reads as paper.
  g.fillStyle = PALETTE.cloudWhite;
  g.fillRect(0, 0, w, h);
  const img = g.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * 6;
    d[i] += n;
    d[i + 1] += n;
    d[i + 2] += n;
  }
  g.putImageData(img, 0, 0);

  // Thin soft-gray frame.
  const m = w * 0.045;
  g.strokeStyle = PALETTE.softGray;
  g.lineWidth = w * 0.003;
  g.strokeRect(m, m, w - 2 * m, h - 2 * m);

  const x = w * 0.11;
  g.textBaseline = 'alphabetic';
  g.fillStyle = PALETTE.inkBlack;

  // Eyebrow
  g.globalAlpha = 0.55;
  g.font = `500 ${w * 0.022}px ${FONT_FAMILY}`;
  g.fillText(GREETING.eyebrow.toUpperCase(), x, h * 0.24);
  g.globalAlpha = 1;

  // Title: large, left-aligned, bold.
  g.font = `700 ${w * 0.085}px ${FONT_FAMILY}`;
  g.fillText(GREETING.title, x - w * 0.004, h * 0.40);

  // Body: light weight.
  g.font = `300 ${w * 0.03}px ${FONT_FAMILY}`;
  const lh = w * 0.045;
  GREETING.lines.forEach((line, i) => g.fillText(line, x, h * 0.53 + i * lh));

  // Signature: the only cobalt accent is the wordmark.
  const sy = h * 0.83;
  g.font = `700 ${w * 0.04}px ${FONT_FAMILY}`;
  g.fillStyle = PALETTE.deepCobalt;
  g.fillText(GREETING.wordmark, x, sy);
  const wm = g.measureText(GREETING.wordmark).width;
  g.fillStyle = PALETTE.inkBlack;
  g.font = `400 ${w * 0.04}px ${FONT_FAMILY}`;
  g.fillText(' ' + GREETING.signature, x + wm, sy);

  return c;
}

/** Soft radial blob used as a fake contact shadow under the capsule. */
export function drawShadowCanvas(size = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(11,11,13,0.55)');
  grad.addColorStop(0.5, 'rgba(11,11,13,0.18)');
  grad.addColorStop(1, 'rgba(11,11,13,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return c;
}

/** Neutral studio sweep for the backdrop: gives the frosted shell something to refract. */
export function drawBackdropCanvas(w = 1024, h = 1024) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(w * 0.5, h * 0.42, 0, w * 0.5, h * 0.5, w * 0.75);
  grad.addColorStop(0, PALETTE.cloudWhite);
  grad.addColorStop(0.55, PALETTE.softGray);
  grad.addColorStop(1, PALETTE.softGray);
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
  return c;
}
