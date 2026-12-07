import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows } from '@react-three/drei';
import { sample, lerp } from '@shared/timeline.js';
import { PALETTE } from '@shared/greeting.js';
import { startPerf, createAdaptive } from '@shared/playback.js';
import Studio from './Lights.jsx';
import Capsule from './Capsule.jsx';
import Paper from './Paper.jsx';

const isMobile = typeof window !== 'undefined' && window.matchMedia('(max-width: 700px)').matches;

export default function App({ pb }) {
  return (
    <Canvas
      dpr={[1, isMobile ? 1.25 : 1.5]}
      frameloop="demand"
      camera={{ fov: 32, position: [0, 0.25, 6.6], near: 0.1, far: 100 }}
      gl={{ antialias: true, toneMapping: THREE.NeutralToneMapping, powerPreference: 'high-performance' }}
      onCreated={({ scene, gl }) => {
        scene.background = new THREE.Color(PALETTE.cloudWhite);
        gl.transmissionResolutionScale = 0.5; // the frosted shell blurs the refraction anyway
        startPerf(gl);
      }}
    >
      <Studio />
      <Scene pb={pb} />
    </Canvas>
  );
}

function Scene({ pb }) {
  const capsule = useRef();
  const halfA = useRef();
  const halfB = useRef();
  const paperRoot = useRef();
  const paperSpin = useRef();
  const rings = useRef([]);
  const paperUniforms = useRef(null); // filled by <Paper>
  const adaptive = useRef(null);
  const invalidate = useThree((s) => s.invalidate);

  // frameloop="demand": wake up when playback changes (click, rewind, end).
  useEffect(() => {
    pb.onChange(() => invalidate());
  }, [pb, invalidate]);

  useFrame((state, dt) => {
    pb.step(dt);
    adaptive.current ??= createAdaptive({ get: () => state.viewport.dpr, set: (v) => state.setDpr(v) });
    adaptive.current.tick(dt * 1000);
    const s = sample(pb.t);
    const it = pb.idleTime;

    // Idle pose, then settle to horizontal (Y snapped to the nearest full turn).
    const ix = 0.35 + Math.sin(it * 0.6) * 0.08;
    const iy = it * 0.45;
    const iz = 0.22;
    const yTarget = Math.round(iy / (2 * Math.PI)) * 2 * Math.PI;
    capsule.current.rotation.set(lerp(ix, 0, s.settle), lerp(iy, yTarget, s.settle), lerp(iz, 0, s.settle));
    const float = pb.reduced ? 0 : Math.sin(it * 1.3) * 0.08;
    capsule.current.position.y = lerp(float, 0, s.settle);

    halfA.current.position.set(s.halfOffset, 0, s.halfBack);
    halfB.current.position.set(-s.halfOffset, 0, s.halfBack);
    halfA.current.rotation.x = s.halfSpin;
    halfB.current.rotation.x = -s.halfSpin;
    halfA.current.scale.setScalar(s.halfScale);
    halfB.current.scale.setScalar(s.halfScale);

    paperRoot.current.position.fromArray(s.paperPos);
    paperRoot.current.rotation.set(0, s.paperYaw, s.paperRotZ);
    paperSpin.current.rotation.y = s.paperSpin;
    if (paperUniforms.current) paperUniforms.current.uProgress.value = s.unroll;
    for (const r of rings.current) {
      if (!r) continue;
      r.scale.setScalar(Math.max(s.ringScale, 0.001));
      r.visible = s.ringScale > 0.001;
    }

    const fit = Math.max(1, 1.25 / state.camera.aspect);
    state.camera.position.set(0, s.cameraY, s.cameraZ * fit);
    state.camera.lookAt(0, 0, 0);

    // Keep rendering only while something moves; once the paper is open the page goes idle.
    if (pb.dir !== 0 || (pb.t === 0 && !pb.frozen && !pb.reduced)) state.invalidate();
  });

  return (
    <>
      <group ref={capsule}>
        <Capsule
          halfARef={halfA}
          halfBRef={halfB}
          onPick={(e) => {
            e.stopPropagation();
            if (pb.phase === 'idle') pb.trigger();
          }}
        />
        <group ref={paperRoot}>
          <group ref={paperSpin}>
            <Paper uniformsRef={paperUniforms} ringsRef={rings} />
          </group>
        </group>
      </group>
      {/* Real-time contact shadow (depth rendered from below), wide enough for the open halves */}
      <ContactShadows position={[0, -1.15, 0]} opacity={0.35} scale={[12, 4]} blur={2.8} far={2.6} resolution={512} color={PALETTE.inkBlack} />
    </>
  );
}
