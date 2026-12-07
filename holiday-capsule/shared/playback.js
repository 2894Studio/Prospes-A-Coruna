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

/**
 * Frame statistics for any three.js renderer (vanilla or R3F's `gl`).
 * Always collects into window.__perf (cheap); the on-screen HUD shows with
 * ?perf or by pressing P. draw calls / triangles are totals per frame,
 * including the extra passes the transmission material renders.
 */
export function startPerf(renderer) {
  renderer.info.autoReset = false; // count every internal pass until we sample
  const stats = (window.__perf = { fps: 0, ms: 0, calls: 0, tris: 0, dpr: renderer.getPixelRatio() });
  let hud = null;
  const show = (on) => {
    if (on && !hud) {
      hud = document.createElement('pre');
      hud.style.cssText =
        'position:fixed;left:12px;bottom:12px;margin:0;padding:8px 10px;border-radius:6px;' +
        'font:12px/1.4 "DM Sans",system-ui,sans-serif;background:#0B0B0D;color:#F7F8FA;z-index:9;pointer-events:none';
      document.body.appendChild(hud);
    }
    if (hud) hud.style.display = on ? 'block' : 'none';
  };
  show(new URLSearchParams(location.search).has('perf'));
  addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() === 'p' && !e.metaKey && !e.ctrlKey) show(!hud || hud.style.display === 'none');
  });

  let last = performance.now(), rendered = 0, calls = 0, tris = 0;
  const loop = (now) => {
    const r = renderer.info.render;
    if (r.calls > 0) {
      rendered++;
      calls += r.calls;
      tris += r.triangles;
    }
    renderer.info.reset();
    if (now - last >= 500) {
      const dt = now - last;
      stats.fps = Math.round((rendered * 1000) / dt); // frames actually rendered per second (0 when the scene is static)
      stats.dpr = +renderer.getPixelRatio().toFixed(2);
      if (rendered) {
        stats.ms = +(dt / rendered).toFixed(1);
        stats.calls = Math.round(calls / rendered);
        stats.tris = Math.round(tris / rendered);
      }
      if (hud) hud.textContent = `${stats.fps} fps · ${stats.ms} ms\n${stats.calls} draw calls · ${stats.tris} tris\nDPR ${stats.dpr}`;
      last = now; rendered = calls = tris = 0;
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  return stats;
}

/**
 * Lowers the pixel ratio a step when the average frame is slower than targetMs.
 * Call tick(ms) once per rendered frame. Only ever steps down (no flapping).
 */
export function createAdaptive({ get, set, min = 0.75, step = 0.25, targetMs = 24 }) {
  let warm = 0, n = 0, sum = 0;
  return {
    tick(ms) {
      if (ms > 250) return; // tab was hidden or the page stalled: not a real sample
      if (warm++ < 20) return; // skip shader compile / first frames
      sum += ms;
      if (++n < 45) return;
      if (sum / n > targetMs && get() > min) {
        set(Math.max(min, get() - step));
        warm = 0;
      }
      n = sum = 0;
    },
  };
}
