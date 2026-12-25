// Bends everything that is drawn along the shape of the track. The whole world is built on a straight course (x is the
// distance to the side, z is minus the way), and every vertex is moved to its real place just before it is drawn.
// Import this before any material is made. A material with userData.flat = true is not bent: sky, far mountains, things around the camera.
import * as THREE from 'three';
import { table, anchor, setTrack, setAnchor, bend } from './track.js';

const data = new Float32Array(table.count * 8), map = new THREE.DataTexture(data, table.count, 2, THREE.RGBAFormat, THREE.FloatType);
export const shared = { bendMap: { value: map }, bendAt: { value: new THREE.Vector4() }, bendDir: { value: new THREE.Vector2(1, 0) } };
let shown = '';
const GLSL = `uniform highp sampler2D bendMap; uniform vec4 bendAt; uniform vec2 bendDir;
vec4 bent(vec4 w){ float q=-w.z-(${table.from.toFixed(1)}), f=clamp(q,0.,${(table.count - 1.001).toFixed(3)}), more=q-f; int i=int(f); f-=float(i);
  vec4 a=mix(texelFetch(bendMap,ivec2(i,0),0),texelFetch(bendMap,ivec2(i+1,0),0),f), b=mix(texelFetch(bendMap,ivec2(i,1),0),texelFetch(bendMap,ivec2(i+1,1),0),f);
  float m=w.x>0.?b.x:b.y, u=m*tanh(clamp(w.x/m,-9.,9.)), c=cos(a.z), n=sin(a.z); vec2 d=a.xy+vec2(c,n)*more+vec2(-n,c)*u-bendAt.xy;
  return vec4(dot(d,vec2(-bendDir.y,bendDir.x))+bendAt.z, w.y, -bendAt.w-dot(d,bendDir), 1.); }
`;
function patch(s) {
  if (s.vertexShader.includes('bendMap')) return; Object.assign(s.uniforms, shared);
  s.vertexShader = GLSL + s.vertexShader
    .replace('#include <project_vertex>', `vec4 bendW=vec4(transformed,1.);
#ifdef USE_INSTANCING
bendW=instanceMatrix*bendW;
#endif
vec4 mvPosition=viewMatrix*bent(modelMatrix*bendW); gl_Position=projectionMatrix*mvPosition;`)
    .replace('#include <worldpos_vertex>', `#if defined(USE_ENVMAP) || defined(DISTANCE) || defined(USE_SHADOWMAP) || defined(USE_TRANSMISSION) || NUM_SPOT_LIGHT_COORDS > 0
vec4 worldPosition=vec4(transformed,1.);
#ifdef USE_INSTANCING
worldPosition=instanceMatrix*worldPosition;
#endif
worldPosition=bent(modelMatrix*worldPosition);
#endif`)
    .replace(/modelViewMatrix\s*\*\s*vec4\(([^()]*),\s*1\.0?\s*\)/g, 'viewMatrix*bent(modelMatrix*vec4($1,1.))')
    .replace(/modelViewMatrix\[\s*3\s*\]/g, 'viewMatrix*bent(modelMatrix[3])')
    .replace(/\bviewMatrix\s*\*\s*m\b/g, 'viewMatrix*bent(m)');
}
// Every material gets it, also those that change their own shader
const own = new WeakMap(); let deep = 0; // a change may call an older one inside it: bend only after the outer one
Object.defineProperty(THREE.Material.prototype, 'onBeforeCompile', { configurable: true, get() { const m = this, f = own.get(m); return (s, r) => { deep++; try { f?.(s, r); } finally { deep--; } if (!deep && !m.userData.flat) patch(s); }; }, set(f) { own.set(this, f); } });
THREE.Material.prototype.customProgramCacheKey = function () { return (this.userData.flat ? 'flat' : 'bent') + (own.get(this) || '').toString(); };

// What the camera can see is decided before the bending, so the test uses the place where a thing is really drawn
const sees = THREE.Frustum.prototype.intersectsSphere, ball = new THREE.Sphere();
THREE.Frustum.prototype.intersectsSphere = function (s) { if (s.radius > 60) return true; ball.copy(s); bend(ball.center); ball.radius = s.radius * 1.35 + 0.5; return sees.call(this, ball); };

export function aimBend(s, u, id) { // once for every picture, before drawing
  const t = setTrack(id); if (shown !== t.id) { shown = t.id; table.fill(data); map.needsUpdate = true; } setAnchor(s, u); shared.bendAt.value.set(anchor.x, anchor.y, anchor.off, anchor.s); shared.bendDir.value.set(anchor.c, anchor.n);
}
