// Playback state shared by both versions: idle -> forward -> end -> reverse -> idle.
// Also wires the HTML button and the screen-reader copy, and honours ?t=<sec>
// (freezes the timeline for screenshots) and prefers-reduced-motion.
import { DURATION } from './timeline.js';
import { greetingText } from './greeting.js';

const LABELS = {
  idle: 'Abrir la cápsula',
  forward: 'Abriendo…',
  end: 'Repetir',
  reverse: 'Cerrando…',
};

export function createPlayback() {
  const params = new URLSearchParams(location.search);
  const fixedT = params.has('t') ? Math.min(DURATION, Math.max(0, parseFloat(params.get('t')) || 0)) : null;
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const listeners = new Set();

  const pb = {
    t: fixedT ?? 0,
    dir: 0, // 1 playing, -1 rewinding, 0 still
    idleTime: 0, // drives the idle float/rotation; frozen while opened
    frozen: fixedT !== null,
    reduced,
    get phase() {
      if (pb.dir > 0) return 'forward';
      if (pb.dir < 0) return 'reverse';
      return pb.t >= DURATION ? 'end' : 'idle';
    },
    onChange(fn) {
      listeners.add(fn);
      fn(pb.phase);
    },
    trigger() {
      if (pb.frozen || pb.dir !== 0) return;
      pb.dir = pb.t >= DURATION ? -1 : 1;
      emit();
    },
    step(dt) {
      dt = Math.min(dt, 0.05);
      if (pb.frozen) return;
      if (pb.dir === 0) {
        if (pb.t === 0 && !reduced) pb.idleTime += dt;
        return;
      }
      const speed = (reduced ? 2 : 1) * (pb.dir < 0 ? 2.2 : 1);
      pb.t += dt * speed * pb.dir;
      if (pb.t >= DURATION) {
        pb.t = DURATION;
        pb.dir = 0;
        emit();
      } else if (pb.t <= 0) {
        pb.t = 0;
        pb.dir = 0;
        emit();
      }
    },
  };
  const emit = () => listeners.forEach((fn) => fn(pb.phase));
  window.__capsule = pb; // handy for debugging / automated checks
  return pb;
}

/** Hook up the <button id="play"> and the visually hidden greeting. */
export function bindUI(pb) {
  const btn = document.getElementById('play');
  const sr = document.getElementById('sr-greeting');
  if (sr) sr.textContent = greetingText();
  if (!btn) return;
  btn.addEventListener('click', () => pb.trigger());
  pb.onChange((phase) => {
    btn.textContent = LABELS[phase];
    btn.disabled = phase === 'forward' || phase === 'reverse';
    document.body.dataset.phase = phase;
  });
}

/** Show the greeting as plain HTML when WebGL is not available. */
export function showFallback() {
  document.body.classList.add('no-webgl');
  const sr = document.getElementById('sr-greeting');
  if (sr) {
    sr.textContent = greetingText();
    sr.className = 'fallback';
  }
}
