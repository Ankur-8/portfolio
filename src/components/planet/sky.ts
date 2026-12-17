import * as THREE from "three";
import { mulberry32 } from "./noise";
import { PLANET_RADIUS } from "./terrain";

/** A shell of twinkle-free stars far behind the planet. */
export function createStars(count = 1800, seed = 11): THREE.Points {
  const rand = mulberry32(seed);
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const tints = [
    new THREE.Color("#fff6e0"),
    new THREE.Color("#ffd6e8"),
    new THREE.Color("#d9e4ff"),
  ];
  const v = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    v.set(rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1).normalize();
    v.multiplyScalar(160 + rand() * 120);
    positions.set([v.x, v.y, v.z], i * 3);
    const c = tints[Math.floor(rand() * tints.length)]
      .clone()
      .multiplyScalar(0.45 + rand() * 0.55);
    colors.set([c.r, c.g, c.b], i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return new THREE.Points(
    geometry,
    new THREE.PointsMaterial({
      size: 0.9,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    }),
  );
}

/** Soft pink-to-amber rim glow around the planet, brighter on the sunlit side. */
export function createAtmosphere(sunDir: THREE.Vector3): THREE.Mesh {
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uSun: { value: sunDir.clone().normalize() },
      uInner: { value: new THREE.Color("#ffb38a") },
      uOuter: { value: new THREE.Color("#c2508f") },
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
      uniform vec3 uInner;
      uniform vec3 uOuter;
      varying vec3 vNormal;
      varying vec3 vWorldNormal;
      void main() {
        float rim = pow(max(0.7 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 0.0), 3.5);
        float lit = 0.45 + 0.55 * max(dot(vWorldNormal, uSun), 0.0);
        vec3 color = mix(uOuter, uInner, lit);
        gl_FragColor = vec4(color, clamp(rim * lit * 0.9, 0.0, 0.75));
      }
    `,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
  return new THREE.Mesh(
    new THREE.SphereGeometry(PLANET_RADIUS * 1.22, 64, 48),
    material,
  );
}
