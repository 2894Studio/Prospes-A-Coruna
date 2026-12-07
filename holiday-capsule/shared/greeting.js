// Single source for the greeting copy and the 2894_ brand tokens.
// Edit the text here; both the vanilla and the R3F versions read it.

export const PALETTE = {
  cloudWhite: '#F7F8FA',
  skyBlue: '#7DB7FF',
  deepCobalt: '#0A46FF', // the one accent per layout: the 2894_ wordmark
  softGray: '#E6E8EC',
  inkBlack: '#0B0B0D',
};

export const GREETING = {
  eyebrow: 'Diciembre 2026',
  title: 'Felices fiestas',
  lines: [
    'Gracias por un 2026 lleno de buenas ideas.',
    'Que 2027 traiga procesos más inteligentes',
    'y equipos más libres para crear.',
  ],
  wordmark: '2894_',
  signature: 'Studio',
};

export const FONT_FAMILY = '"DM Sans", system-ui, sans-serif';

/** Plain-text version for screen readers and the no-WebGL fallback. */
export function greetingText() {
  return [
    GREETING.title + '.',
    GREETING.lines.join(' '),
    `${GREETING.wordmark} ${GREETING.signature}`,
  ].join(' ');
}
