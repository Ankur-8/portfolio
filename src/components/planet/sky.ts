import * as THREE from "three";
import { PLANET_RADIUS } from "./terrain";

/**
 * A pale daytime haze round the planet's edge, a little warmer on the sunlit
 * side. It is blended normally (not added) so it still shows against the
 * light sky behind the page.
 */
export function createAtmosphere(sunDir: THREE.Vector3) {
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uSun: { value: sunDir.clone().normalize() },
      uLit: { value: new THREE.Color("#fff8e8") },
      uShade: { value: new THREE.Color("#d7ecf6") },
      /** 1 in fair weather, fading toward 0 as it clouds over. */
      uClear: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vWorldNormal;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSun;
      uniform vec3 uLit;
      uniform vec3 uShade;
      uniform float uClear;
      varying vec3 vNormal;
      varying vec3 vWorldNormal;
      void main() {
        float rim = pow(max(0.72 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 0.0), 3.0);
        float lit = max(dot(vWorldNormal, uSun), 0.0);
        vec3 color = mix(uShade, uLit, lit);
        gl_FragColor = vec4(color, clamp(rim * 1.1, 0.0, 0.6) * uClear);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
    // Drawn before everything else, so that summits and towers tall enough to
    // poke through the haze are not painted over. Only materials that are not
    // marked transparent can go first, so the usual blend is spelled out.
    blending: THREE.CustomBlending,
    blendSrcAlpha: THREE.OneFactor,
    blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  });
  const haze = new THREE.Mesh(
    new THREE.SphereGeometry(PLANET_RADIUS * 1.2, 64, 48),
    material,
  );
  haze.renderOrder = -1;
  return haze;
}
