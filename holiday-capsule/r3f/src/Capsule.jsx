import { useMemo } from 'react';
import * as THREE from 'three';
import { MeshTransmissionMaterial } from '@react-three/drei';
import { DIMS } from '@shared/timeline.js';
import { PALETTE } from '@shared/greeting.js';
import { capsuleHalfData } from '@shared/capsuleGeometry.js';

// Default: plain MeshPhysicalMaterial (one shared transmission pass, same as the vanilla
// version). ?mat=drei switches to drei's MeshTransmissionMaterial, which renders the
// whole scene again for every instance and is much heavier.
const usePhysical = new URLSearchParams(window.location.search).get('mat') !== 'drei';
const isMobile = window.matchMedia('(max-width: 700px)').matches;

const SHELL = {
  color: '#ffffff',
  roughness: 0.32,
  metalness: 0.02,
  thickness: 0.6,
  ior: 1.5,
  attenuationColor: PALETTE.skyBlue,
  attenuationDistance: 6,
  clearcoat: 0.4,
  clearcoatRoughness: 0.2,
};

function ShellMaterial() {
  if (usePhysical) {
    return <meshPhysicalMaterial {...SHELL} transmission={0.92} dispersion={0.3} side={THREE.FrontSide} />;
  }
  return (
    <MeshTransmissionMaterial
      {...SHELL}
      transmission={0.95}
      chromaticAberration={0.08}
      anisotropicBlur={0.3}
      distortion={0.08}
      distortionScale={0.4}
      temporalDistortion={0}
      samples={3}
      resolution={384}
    />
  );
}

// Clear inner parts: translucent but NOT transmissive (transmission re-renders the scene).
const Tube = () => (
  <meshPhysicalMaterial color="#ffffff" transparent opacity={0.22} roughness={0.05} depthWrite={false} side={THREE.DoubleSide} />
);

export default function Capsule({ halfARef, halfBRef, onPick }) {
  const halfGeo = useMemo(() => {
    const { positions, indices } = capsuleHalfData();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  }, []);

  return (
    <>
      <group ref={halfARef}>
        <Half geometry={halfGeo} withNeck onPick={onPick} />
      </group>
      <group ref={halfBRef} rotation-y={Math.PI}>
        <Half geometry={halfGeo} onPick={onPick} />
      </group>
    </>
  );
}

function Half({ geometry, withNeck = false, onPick }) {
  const coreLen = DIMS.bodyLength - 0.06;
  const neckR = DIMS.radius * 0.88;
  return (
    <group>
      <mesh
        geometry={geometry}
        onClick={onPick}
        onPointerOver={() => document.body.dataset.phase === 'idle' && (document.body.style.cursor = 'pointer')}
        onPointerOut={() => (document.body.style.cursor = '')}
      >
        <ShellMaterial />
      </mesh>
      {/* Clear inner core tube */}
      <mesh rotation-z={Math.PI / 2} position-x={coreLen / 2 + 0.04}>
        <cylinderGeometry args={[0.34, 0.34, coreLen, 64, 1, true]} />
        <Tube />
      </mesh>
      {/* Metal retaining ring at the seam */}
      <mesh rotation-y={Math.PI / 2} position-x={0.05}>
        <torusGeometry args={[0.39, 0.016, 12, 96]} />
        <Metal />
      </mesh>
      {withNeck && (
        <>
          <mesh rotation-z={Math.PI / 2} position-x={-0.08}>
            <cylinderGeometry args={[neckR, neckR, 0.16, 96, 1, true]} />
            <Tube />
          </mesh>
          {[0, 1, 2].map((i) => (
            <mesh key={i} rotation-y={Math.PI / 2} position-x={-0.03 - i * 0.045}>
              <torusGeometry args={[neckR, 0.008, 8, 96]} />
              <Metal />
            </mesh>
          ))}
        </>
      )}
    </group>
  );
}

export const Metal = () => <meshStandardMaterial color={PALETTE.softGray} metalness={1} roughness={0.22} />;
