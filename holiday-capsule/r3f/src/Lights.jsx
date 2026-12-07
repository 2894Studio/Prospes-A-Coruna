import { useMemo } from 'react';
import * as THREE from 'three';
import { Environment, Lightformer } from '@react-three/drei';
import { PALETTE } from '@shared/greeting.js';
import { drawBackdropCanvas } from '@shared/paperTexture.js';

// Procedural studio HDRI: drei renders these Lightformers into a cube map once
// (no external .hdr download). Pass ?hdr=<url> to use a real equirect .hdr instead.
const hdr = new URLSearchParams(window.location.search).get('hdr');

export default function Studio() {
  const backdrop = useMemo(() => {
    const t = new THREE.CanvasTexture(drawBackdropCanvas());
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);

  return (
    <>
      {hdr ? (
        <Environment files={hdr} environmentIntensity={0.9} />
      ) : (
        <Environment resolution={256} frames={1} environmentIntensity={0.9}>
          <color attach="background" args={[PALETTE.softGray]} />
          {/* Overhead softbox */}
          <Lightformer form="rect" intensity={3} position={[0, 5, 0]} rotation-x={Math.PI / 2} scale={[8, 4, 1]} />
          {/* Vertical strip lights: they give the long clean highlights on the ribs */}
          <Lightformer form="rect" intensity={4} position={[-5, 1, 2]} rotation-y={Math.PI / 2} scale={[1, 6, 1]} />
          <Lightformer form="rect" intensity={4} position={[5, 1, 2]} rotation-y={-Math.PI / 2} scale={[1, 6, 1]} />
          {/* Key panel in front */}
          <Lightformer form="rect" intensity={2} position={[0, 1, 6]} scale={[8, 4, 1]} />
          {/* Cool rim from behind */}
          <Lightformer form="ring" color={PALETTE.skyBlue} intensity={3} position={[-3, 2, -5]} scale={3} />
        </Environment>
      )}
      <directionalLight position={[3, 4, 5]} intensity={1.6} />
      <directionalLight position={[-4, 1.5, -3]} intensity={2.2} color={PALETTE.skyBlue} />
      <directionalLight position={[4, -1, -3]} intensity={1.4} />
      <mesh position={[0, 0, -6]}>
        <planeGeometry args={[30, 18]} />
        <meshBasicMaterial map={backdrop} toneMapped={false} />
      </mesh>
    </>
  );
}
