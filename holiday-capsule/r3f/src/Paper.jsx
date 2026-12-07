import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { DIMS } from '@shared/timeline.js';
import { applyPaperShader, makePaperUniforms } from '@shared/paperShader.js';
import { loadBrandFont, drawPaperCanvas } from '@shared/paperTexture.js';
import { Metal } from './Capsule.jsx';

export default function Paper({ uniformsRef, ringsRef }) {
  const gl = useThree((s) => s.gl);
  const [map, setMap] = useState(null);
  const uniforms = useMemo(() => makePaperUniforms(DIMS), []);
  uniformsRef.current = uniforms;

  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(DIMS.paperWidth, DIMS.paperHeight, 360, 6);
    g.translate(DIMS.paperWidth / 2, 0, 0);
    return g;
  }, []);

  useEffect(() => {
    let alive = true;
    loadBrandFont().then(() => {
      if (!alive) return;
      const t = new THREE.CanvasTexture(drawPaperCanvas(DIMS.paperWidth / DIMS.paperHeight));
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = gl.capabilities.getMaxAnisotropy();
      setMap(t);
    });
    return () => {
      alive = false;
    };
  }, [gl]);

  const b = DIMS.paperThickness / (2 * Math.PI);
  const r0 = DIMS.rollInnerRadius;
  const rollOuter = r0 + b * ((-r0 + Math.sqrt(r0 * r0 + 2 * b * DIMS.paperWidth)) / b);

  return (
    <>
      <mesh geometry={geometry} frustumCulled={false}>
        <meshStandardMaterial
          key={map ? 'with-map' : 'no-map'}
          map={map}
          roughness={0.85}
          side={THREE.DoubleSide}
          onBeforeCompile={(shader) => applyPaperShader(shader, uniforms)}
          customProgramCacheKey={() => 'paper-roll'}
        />
      </mesh>
      {[-1, 1].map((s, i) => (
        <mesh
          key={s}
          ref={(el) => (ringsRef.current[i] = el)}
          rotation-x={Math.PI / 2}
          position-y={s * (DIMS.paperHeight / 2 - 0.09)}
        >
          <torusGeometry args={[rollOuter + 0.012, 0.012, 12, 64]} />
          <Metal />
        </mesh>
      ))}
    </>
  );
}
