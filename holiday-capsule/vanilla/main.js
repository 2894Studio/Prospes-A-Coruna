// Vanilla Three.js version. Run a static server from holiday-capsule/ and open /vanilla/.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { DIMS, sample, lerp } from '../shared/timeline.js';
import { PALETTE } from '../shared/greeting.js';
import { capsuleHalfData } from '../shared/capsuleGeometry.js';
import { applyPaperShader, makePaperUniforms } from '../shared/paperShader.js';
import { loadBrandFont, drawPaperCanvas, drawShadowCanvas, drawBackdropCanvas } from '../shared/paperTexture.js';
import { createPlayback, bindUI, showFallback, startPerf, createAdaptive } from '../shared/playback.js';

const pb = createPlayback();
bindUI(pb);

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
} catch (e) {
  showFallback();
  throw e;
}
const isMobile = matchMedia('(max-width: 700px)').matches;
renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile ? 1.25 : 1.5));
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.transmissionResolutionScale = 0.5; // the frosted shell blurs the refraction anyway
document.getElementById('scene').appendChild(renderer.domElement);
startPerf(renderer);

const scene = new THREE.Scene();
scene.background = new THREE.Color(PALETTE.cloudWhite);
const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);

// ---------- Environment & lights ----------
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.85;
const hdrUrl = new URLSearchParams(location.search).get('hdr');
if (hdrUrl) {
  // Optional: drop in any equirectangular .hdr (e.g. a Poly Haven studio) with ?hdr=<url>
  new HDRLoader().load(hdrUrl, (tex) => {
    scene.environment = pmrem.fromEquirectangular(tex).texture;
    tex.dispose();
  });
}

const key = new THREE.DirectionalLight(0xffffff, 1.6);
key.position.set(3, 4, 5);
const rimCool = new THREE.DirectionalLight(PALETTE.skyBlue, 2.2);
rimCool.position.set(-4, 1.5, -3);
const rimWarm = new THREE.DirectionalLight(0xffffff, 1.4);
rimWarm.position.set(4, -1, -3);
scene.add(key, rimCool, rimWarm);

// Backdrop sweep + contact shadow
const backdrop = new THREE.Mesh(
  new THREE.PlaneGeometry(30, 18),
  new THREE.MeshBasicMaterial({ map: canvasTex(drawBackdropCanvas()), toneMapped: false }),
);
backdrop.position.z = -6;
scene.add(backdrop);

const shadow = new THREE.Mesh(
  new THREE.PlaneGeometry(4.2, 1.4),
  new THREE.MeshBasicMaterial({ map: canvasTex(drawShadowCanvas()), transparent: true, depthWrite: false, opacity: 0.5 }),
);
shadow.rotation.x = -Math.PI / 2;
shadow.position.y = -1.15;
scene.add(shadow);

// ---------- Capsule ----------
const shellMat = new THREE.MeshPhysicalMaterial({
  color: 0xffffff,
  transmission: 0.92,
  roughness: 0.32,
  metalness: 0.02,
  thickness: 0.6,
  ior: 1.5,
  dispersion: 0.3,
  attenuationColor: new THREE.Color(PALETTE.skyBlue),
  attenuationDistance: 6.0,
  clearcoat: 0.4,
  clearcoatRoughness: 0.2,
  specularIntensity: 1,
  side: THREE.FrontSide, // DoubleSide + transmission costs an extra back-face pass
});
// Clear inner parts: translucent, NOT transmissive (transmission re-renders the scene per frame).
const coreMat = new THREE.MeshPhysicalMaterial({
  color: 0xffffff, transparent: true, opacity: 0.22, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide,
});
const metalMat = new THREE.MeshStandardMaterial({ color: PALETTE.softGray, metalness: 1, roughness: 0.22 });

const halfGeo = (() => {
  const { positions, indices } = capsuleHalfData();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
})();

function makeHalf(withNeck) {
  const g = new THREE.Group();
  const shell = new THREE.Mesh(halfGeo, shellMat);
  shell.userData.pick = true;
  g.add(shell);
  // Clear inner core tube
  const coreLen = DIMS.bodyLength - 0.06;
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, coreLen, 64, 1, true), coreMat);
  core.rotation.z = Math.PI / 2;
  core.position.x = coreLen / 2 + 0.04;
  g.add(core);
  // Metal retaining ring at the seam
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.016, 12, 96), metalMat);
  ring.rotation.y = Math.PI / 2;
  ring.position.x = 0.05;
  g.add(ring);
  if (withNeck) {
    // Threaded neck that screws into the other half
    const r = DIMS.radius * 0.88;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.16, 96, 1, true), coreMat);
    neck.rotation.z = Math.PI / 2;
    neck.position.x = -0.08;
    g.add(neck);
    for (let i = 0; i < 3; i++) {
      const thread = new THREE.Mesh(new THREE.TorusGeometry(r, 0.008, 8, 96), metalMat);
      thread.rotation.y = Math.PI / 2;
      thread.position.x = -0.03 - i * 0.045;
      g.add(thread);
    }
  }
  return g;
}

const capsule = new THREE.Group();
const halfA = makeHalf(true);
const halfB = makeHalf(false);
halfB.rotation.y = Math.PI;
capsule.add(halfA, halfB);
scene.add(capsule);

// ---------- Paper ----------
const paperUniforms = makePaperUniforms(DIMS);
// Neutral tone mapping (set on the renderer) keeps the paper white and the cobalt wordmark on-brand.
const paperMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, side: THREE.DoubleSide });
paperMat.onBeforeCompile = (shader) => applyPaperShader(shader, paperUniforms);
paperMat.customProgramCacheKey = () => 'paper-roll';
const paperGeo = new THREE.PlaneGeometry(DIMS.paperWidth, DIMS.paperHeight, 360, 6);
paperGeo.translate(DIMS.paperWidth / 2, 0, 0);
const paper = new THREE.Mesh(paperGeo, paperMat);
paper.frustumCulled = false;

const paperSpin = new THREE.Group(); // rotation about the roll axis
paperSpin.add(paper);
const paperRoot = new THREE.Group(); // position + stand-up rotation
paperRoot.add(paperSpin);
capsule.add(paperRoot);

// Retaining rings around the roll
const b = DIMS.paperThickness / (2 * Math.PI);
const r0 = DIMS.rollInnerRadius;
const rollOuter = r0 + b * ((-r0 + Math.sqrt(r0 * r0 + 2 * b * DIMS.paperWidth)) / b);
const rollRings = [];
for (const s of [-1, 1]) {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(rollOuter + 0.012, 0.012, 12, 64), metalMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = s * (DIMS.paperHeight / 2 - 0.09);
  paperRoot.add(ring);
  rollRings.push(ring);
}

loadBrandFont().then(() => {
  const tex = canvasTex(drawPaperCanvas(DIMS.paperWidth / DIMS.paperHeight));
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  paperMat.map = tex;
  paperMat.needsUpdate = true;
  force = true;
});

// ---------- Interaction ----------
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
renderer.domElement.addEventListener('click', (e) => {
  if (pb.phase !== 'idle') return;
  pointer.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  if (raycaster.intersectObject(capsule, true).some((h) => h.object.userData.pick)) pb.trigger();
});

// ---------- Resize ----------
let fitScale = 1;
let force = true; // redraw even if the pose did not change (resize, texture load, DPR change)
function resize() {
  force = true;
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h);
  camera.aspect = w / h;
  fitScale = Math.max(1, 1.25 / camera.aspect); // keep the open sheet in frame on portrait screens
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

// ---------- Animation ----------
const idleRot = new THREE.Euler();
const timer = new THREE.Timer();
timer.connect(document);

const adaptive = createAdaptive({
  get: () => renderer.getPixelRatio(),
  set: (v) => {
    renderer.setPixelRatio(v);
    renderer.setSize(innerWidth, innerHeight);
    force = true;
  },
});
let lastKey = '';

renderer.setAnimationLoop((now) => {
  timer.update(now);
  const dt = timer.getDelta();
  pb.step(dt);
  // Nothing moves once the paper is open (or with ?t=): skip the render entirely.
  const key = pb.t + '|' + (pb.t === 0 ? pb.idleTime : 0);
  if (key === lastKey && !force) return;
  lastKey = key;
  force = false;
  adaptive.tick(dt * 1000);
  const s = sample(pb.t);
  const it = pb.idleTime;

  // Idle pose (frozen while the sequence runs, since idleTime stops advancing).
  idleRot.set(0.35 + Math.sin(it * 0.6) * 0.08, it * 0.45, 0.22);
  // Settle to horizontal: snap the Y spin to the nearest full turn so it never unwinds.
  const yTarget = Math.round(idleRot.y / (2 * Math.PI)) * 2 * Math.PI;
  capsule.rotation.set(
    lerp(idleRot.x, 0, s.settle),
    lerp(idleRot.y, yTarget, s.settle),
    lerp(idleRot.z, 0, s.settle),
  );
  const float = pb.reduced ? 0 : Math.sin(it * 1.3) * 0.08;
  capsule.position.y = lerp(float, 0, s.settle);

  halfA.position.set(s.halfOffset, 0, s.halfBack);
  halfB.position.set(-s.halfOffset, 0, s.halfBack);
  halfA.rotation.x = s.halfSpin;
  halfB.rotation.x = -s.halfSpin;
  halfA.scale.setScalar(s.halfScale);
  halfB.scale.setScalar(s.halfScale);

  paperRoot.position.fromArray(s.paperPos);
  paperRoot.rotation.set(0, s.paperYaw, s.paperRotZ);
  paperSpin.rotation.y = s.paperSpin;
  paperUniforms.uProgress.value = s.unroll;
  for (const r of rollRings) {
    r.scale.setScalar(Math.max(s.ringScale, 0.001));
    r.visible = s.ringScale > 0.001;
  }

  shadow.scale.set(1 + s.halfOffset * 0.35, 1, 1);
  shadow.material.opacity = s.shadowOpacity - capsule.position.y * 0.6;

  camera.position.set(0, s.cameraY, s.cameraZ * fitScale);
  camera.lookAt(0, 0, 0);
  renderer.render(scene, camera);
});

function canvasTex(canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
