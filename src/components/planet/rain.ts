import * as THREE from "three";
import { PLANET_RADIUS } from "./terrain";

const DROPS = 5200;
/** Rain falls through a shell this deep above the ground. */
const DEPTH = 6;

/**
 * Vancouver weather: fine paper streaks falling toward the planet from every
 * side. The falling happens in the shader, so it costs nothing per drop here.
 */
export class Rain {
  readonly mesh: THREE.InstancedMesh;
  private readonly material: THREE.ShaderMaterial;

  constructor() {
    this.material = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uAmount: { value: 0 } },
      vertexShader: /* glsl */ `
        attribute vec2 fall;
        uniform float uTime;
        varying float vFade;
        void main() {
          vec3 up = normalize(mat3(instanceMatrix) * vec3(0.0, 1.0, 0.0));
          float height = ${DEPTH.toFixed(1)} * (1.0 - fract(fall.x + uTime * fall.y));
          vFade = smoothstep(${DEPTH.toFixed(1)}, ${(DEPTH - 1).toFixed(1)}, height);
          vec3 at = up * (${(PLANET_RADIUS - 0.1).toFixed(1)} + height) + mat3(instanceMatrix) * position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(at, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uAmount;
        varying float vFade;
        void main() {
          gl_FragColor = vec4(0.93, 0.97, 1.0, 0.5 * uAmount * vFade);
        }
      `,
      transparent: true,
      depthWrite: false,
    });
    const streak = new THREE.CylinderGeometry(0.009, 0.009, 0.34, 3, 1, true);
    const fall = new Float32Array(DROPS * 2);
    this.mesh = new THREE.InstancedMesh(streak, this.material, DROPS);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const y = new THREE.Vector3(0, 1, 0);
    const dir = new THREE.Vector3();
    for (let i = 0; i < DROPS; i++) {
      q.setFromUnitVectors(y, dir.randomDirection());
      this.mesh.setMatrixAt(i, m.makeRotationFromQuaternion(q));
      fall[i * 2] = Math.random();
      fall[i * 2 + 1] = 0.9 + Math.random() * 0.5;
    }
    streak.setAttribute("fall", new THREE.InstancedBufferAttribute(fall, 2));
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }

  /** amount is 0 for dry and 1 for a proper downpour. */
  update(dt: number, amount: number) {
    this.mesh.visible = amount > 0.01;
    this.material.uniforms.uTime.value += dt;
    this.material.uniforms.uAmount.value = amount;
  }
}
