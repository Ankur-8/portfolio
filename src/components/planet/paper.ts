import * as THREE from "three";

// Everything on the planet is "made of paper": matte card with a faint grain
// and some uneven mottling, computed in the shader from world position so it
// needs no UVs or texture files.

const GRAIN_VERTEX = /* glsl */ `
  vec4 paperPos = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    paperPos = instanceMatrix * paperPos;
  #endif
  vPaperPos = (modelMatrix * paperPos).xyz;
`;

const GRAIN_FRAGMENT = /* glsl */ `
  {
    float fine = paperNoise(vPaperPos * 14.0) - 0.5;
    float mottle = paperNoise(vPaperPos * 2.3 + 7.0) - 0.5;
    diffuseColor.rgb *= 1.0 + fine * 0.075 + mottle * 0.06;
  }
`;

const NOISE = /* glsl */ `
  varying vec3 vPaperPos;
  float paperHash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float paperNoise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(
        mix(paperHash(i), paperHash(i + vec3(1, 0, 0)), f.x),
        mix(paperHash(i + vec3(0, 1, 0)), paperHash(i + vec3(1, 1, 0)), f.x),
        f.y
      ),
      mix(
        mix(paperHash(i + vec3(0, 0, 1)), paperHash(i + vec3(1, 0, 1)), f.x),
        mix(paperHash(i + vec3(0, 1, 1)), paperHash(i + vec3(1, 1, 1)), f.x),
        f.y
      ),
      f.z
    );
  }
`;

/** A matte, flat-shaded card material with paper grain. */
export function paperMaterial(
  params: THREE.MeshStandardMaterialParameters = {},
): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({
    roughness: 1,
    metalness: 0,
    flatShading: true,
    ...params,
  });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vPaperPos;")
      .replace("#include <project_vertex>", `#include <project_vertex>\n${GRAIN_VERTEX}`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${NOISE}`)
      .replace("#include <color_fragment>", `#include <color_fragment>\n${GRAIN_FRAGMENT}`);
  };
  // Every paper material compiles to the same program.
  material.customProgramCacheKey = () => "paper";
  return material;
}
