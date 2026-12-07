// Roll / unroll deformation for the greeting paper, injected into a standard
// three.js material with onBeforeCompile (works for MeshStandardMaterial and
// MeshPhysicalMaterial in both versions).
//
// The paper is a plane with x in [0, W] (left edge at 0). With progress p the
// strip [0, p*W] lies flat; the rest is wound on an Archimedean spiral
// r(phi) = r0 + b*phi (b = thickness / 2pi) that sits in front of the paper
// (+z, text on the inside like a real scroll) and travels across as it unwinds. Arc length of the spiral from its centre is
// s(phi) = r0*phi + b*phi^2/2, which we invert analytically.
// Normals are computed analytically from the same parametrisation.

const VERTEX_HEADER = /* glsl */ `
uniform float uProgress;
uniform float uWidth;
uniform float uR0;
uniform float uB;
float paperSpiralPhi(float len) {
  return (-uR0 + sqrt(uR0 * uR0 + 2.0 * uB * len)) / uB;
}
`;

const VERTEX_DEFORM = /* glsl */ `
float pLf = uProgress * uWidth;           // flat length
float pPhiT = paperSpiralPhi(uWidth - pLf); // total wound angle
float pRout = uR0 + uB * pPhiT;            // outer radius of the roll
vec3 paperPos = position;
vec3 objectNormal = vec3(0.0, 0.0, 1.0);
if (position.x > pLf) {
  float ph = paperSpiralPhi(max(uWidth - position.x, 0.0));
  float psi = pPhiT - ph;                  // angle travelled from the contact line
  float R = uR0 + uB * ph;
  paperPos.x = pLf + R * sin(psi);
  paperPos.z = pRout - R * cos(psi);
  objectNormal = vec3(-sin(psi), 0.0, cos(psi));
}
// Keep the piece centred: the roll starts centred on the origin and the flat
// sheet ends centred too.
paperPos.x -= uProgress * uWidth * 0.5;
paperPos.z -= pRout - uR0 * uProgress;
`;

const MAP_FRAGMENT = /* glsl */ `
#ifdef USE_MAP
  vec4 sampledDiffuseColor = texture2D( map, vMapUv );
  if ( gl_FrontFacing ) {
    diffuseColor *= sampledDiffuseColor;
  } else {
    diffuseColor.rgb *= vec3( 0.93, 0.94, 0.95 ); // blank back of the sheet
  }
#endif
`;

/**
 * Patch a three.js shader. `uniforms` is an object of {value} holders that the
 * caller keeps a reference to and updates every frame (uProgress etc.).
 */
export function applyPaperShader(shader, uniforms) {
  Object.assign(shader.uniforms, uniforms);
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\n' + VERTEX_HEADER)
    .replace('#include <beginnormal_vertex>', VERTEX_DEFORM)
    .replace('#include <begin_vertex>', 'vec3 transformed = paperPos;');
  shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', MAP_FRAGMENT);
}

/** Uniform holders with the shared dimensions. */
export function makePaperUniforms(dims) {
  return {
    uProgress: { value: 0 },
    uWidth: { value: dims.paperWidth },
    uR0: { value: dims.rollInnerRadius },
    uB: { value: dims.paperThickness / (2 * Math.PI) },
  };
}
