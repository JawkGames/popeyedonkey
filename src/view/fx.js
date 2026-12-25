// Particles (one instanced draw), shock rings, lightning, light columns and floating numbers.
import { T, scene, GFX } from "./core.js";
import { TAU, clamp } from "../sim/util.js";
const N = 420, P = [], pos = new Float32Array(N * 4), col = new Float32Array(N * 4), ext = new Float32Array(N * 4);
let at = 0, mesh;
const SHAPE = { soft: 0, star: 1, ring: 2, smoke: 3, spark: 4, dot: 5, bubble: 6 };
export function initFx() {
  const q = new T.PlaneGeometry(1, 1), g = new T.InstancedBufferGeometry(); g.index = q.index; g.attributes.position = q.attributes.position; g.attributes.uv = q.attributes.uv;
  for (const [n, a] of [["a", pos], ["c", col], ["e", ext]]) { const b = new T.InstancedBufferAttribute(a, 4); b.setUsage(T.DynamicDrawUsage); g.setAttribute(n, b); }
  for (let i = 0; i < N; i++) P.push({ life: 0 });
  mesh = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
    vertexShader: "attribute vec4 a,c,e;varying vec2 u;varying vec4 k;varying vec2 s;void main(){u=uv-.5;k=c;s=e.xy;vec4 m=viewMatrix*vec4(a.xyz,1.);float r=e.z;vec2 p=position.xy*mat2(cos(r),-sin(r),sin(r),cos(r));p*=vec2(1.,e.w);m.xy+=mat2(cos(r),sin(r),-sin(r),cos(r))*p*a.w*0.+vec2(cos(r)*position.x-sin(r)*position.y*e.w,sin(r)*position.x+cos(r)*position.y*e.w)*a.w;gl_Position=projectionMatrix*m;}",
    fragmentShader: `varying vec2 u;varying vec4 k;varying vec2 s;void main(){float d=length(u)*2.,a=0.;int t=int(s.x+.5);
      if(t==0)a=pow(max(0.,1.-d),1.7);else if(t==1){float q=atan(u.x,u.y);a=smoothstep(1.,.82,d/(.45+.55*pow(abs(cos(q*2.5)),1.8)));}
      else if(t==2)a=smoothstep(.0,.14,1.-d)*smoothstep(.62,.9,d);else if(t==3){float w=.12*sin(u.x*17.+k.r*9.)*sin(u.y*15.);a=smoothstep(1.,.35,d+w)*.8;}
      else if(t==4)a=pow(max(0.,1.-abs(u.x)*2.),2.)*pow(max(0.,1.-abs(u.y)*2.),.6);else if(t==5)a=smoothstep(1.,.85,d);else{a=smoothstep(1.,.93,d)*(.18+.8*smoothstep(.55,.98,d));a+=smoothstep(.22,.1,length(u-vec2(-.17,.18)));}
      a*=k.a;if(a<.004)discard;gl_FragColor=vec4(pow(k.rgb,vec3(.4545))*a,a*(1.-s.y));
    }` }));
  mesh.frustumCulled = false; mesh.renderOrder = 8; scene.add(mesh);
}
const c = new T.Color();
/** add = 0 paint … 1 light */
export function puff(x, y, z, { n = 1, shape = "soft", color = "#fff", size = 0.4, to = 0, life = 0.5, v = 0, up = 0, g = 0, drag = 2, add = 0, spin = 0, spread = 0.1, alpha = 1, long = 1, dir = null } = {}) {
  n = Math.ceil(n * [0.5, 0.8, 1][GFX.level]);
  for (let i = 0; i < n; i++) {
    const p = P[(at = (at + 1) % N)], a = Math.random() * TAU, e = Math.random() * 2 - 1, r = Math.sqrt(1 - e * e), s = v * (0.45 + Math.random() * 0.75);
    c.set(Array.isArray(color) ? color[(Math.random() * color.length) | 0] : color);
    Object.assign(p, { x: x + (Math.random() - 0.5) * spread * 2, y: y + (Math.random() - 0.5) * spread * 2, z: z + (Math.random() - 0.5) * spread * 2, vx: Math.cos(a) * r * s + (dir ? dir[0] * v : 0), vy: e * s + up * (0.6 + Math.random() * 0.6) + (dir ? dir[1] * v : 0), vz: Math.sin(a) * r * s + (dir ? dir[2] * v : 0), life, full: life * (0.75 + Math.random() * 0.4), t: 0, size: size * (0.7 + Math.random() * 0.6), to, g, drag, add, shape: SHAPE[shape], r: c.r, gr: c.g, b: c.b, alpha, spin: (Math.random() - 0.5) * spin, rot: shape === "star" || shape === "smoke" ? a : 0, long });
  }
}
export function stepFx(dt) {
  let n = 0;
  for (const p of P) {
    if (p.life <= 0) continue;
    p.t += dt; if (p.t >= p.full) { p.life = 0; continue; }
    const k = p.t / p.full, d = Math.exp(-p.drag * dt); p.vx *= d; p.vz *= d; p.vy = p.vy * d - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.spin * dt;
    const s = p.size + (p.to - p.size) * (p.to > p.size ? 1 - (1 - k) ** 2 : k), a = p.alpha * (p.to > p.size ? (1 - k) ** 1.5 : Math.min(1, (1 - k) * 2.2));
    pos.set([p.x, p.y, p.z, s], n * 4); col.set([p.r, p.gr, p.b, a], n * 4); ext.set([p.shape, p.add, p.rot, p.long], n * 4); n++;
  }
  mesh.geometry.instanceCount = n; mesh.visible = n > 0;
  if (n) for (const k of ["a", "c", "e"]) { const b = mesh.geometry.attributes[k]; b.clearUpdateRanges(); b.addUpdateRange(0, n * 4); b.needsUpdate = true; }
  for (let i = extras.length - 1; i >= 0; i--) { const e = extras[i]; e.t += dt; if (e.t >= e.life || e.step(e.t / e.life, dt) === false) { scene.remove(e.o); e.free?.(); extras.splice(i, 1); } }
}
export function clearFx() { for (const p of P) p.life = 0; for (const e of extras) { scene.remove(e.o); e.free?.(); } extras.length = 0; }
const extras = [], flat = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
const glowMat = (color, frag, side = T.DoubleSide) => new T.ShaderMaterial({ transparent: true, depthWrite: false, side, blending: T.AdditiveBlending, uniforms: { c: { value: new T.Color(color) }, k: { value: 1 }, t: { value: 0 } }, vertexShader: "varying vec2 u;varying float e;void main(){u=uv;e=abs((normalMatrix*normal).z);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: `uniform vec3 c;uniform float k,t;varying vec2 u;varying float e;void main(){${frag}}` });
export const add = (o, life, step) => { scene.add(o); o.frustumCulled = false; const e = { o, life, t: 0, step, free: () => o.material?.dispose?.() }; extras.push(e); return e; };
/** Flat ring that runs outwards on the ground. */
export function shock(x, y, z, color = "#fff", size = 2, life = 0.4) { const m = new T.Mesh(flat, glowMat(color, "float d=length(u-.5)*2.;float a=smoothstep(1.,.92,d)*smoothstep(.55,.9,d);gl_FragColor=vec4(c*a*k*1.4,1.);")); m.position.set(x, y + 0.05, z); m.renderOrder = 7; add(m, life, (k) => { m.scale.setScalar(size * (0.25 + 0.75 * (1 - (1 - k) ** 3))); m.material.uniforms.k.value = 1 - k; }); }
export function bolt(x, y, z) {
  const pts = [], g = new T.BufferGeometry(); let a = 0, b = 0; const v = [], u = [], ix = [];
  for (let i = 0; i <= 22; i++) { pts.push([x + a, y + i * 1.1, z + b]); a += (Math.random() - 0.5) * 1.1; b += (Math.random() - 0.5) * 0.9; if (i < 2) a = b = 0; }
  const s = new T.Vector3(z, 0, -x).normalize().multiplyScalar(0.5);
  pts.forEach((p, i) => { v.push(p[0] - s.x, p[1], p[2] - s.z, p[0] + s.x, p[1], p[2] + s.z); u.push(0, i / 22, 1, i / 22); if (i) ix.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2); });
  g.setAttribute("position", new T.Float32BufferAttribute(v, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(u, 2)); g.setIndex(ix);
  const m = new T.Mesh(g, glowMat("#cfe6ff", "float d=abs(u.x*2.-1.);float a=smoothstep(.22,.06,d)*2.2+pow(1.-d,3.)*.7;gl_FragColor=vec4(c*a*k,1.);")); m.renderOrder = 9;
  add(m, 0.34, (k) => { m.material.uniforms.k.value = (1 - k) * (k > 0.3 && k < 0.45 ? 0.3 : 1); if (k > 0.97) g.dispose(); });
}
/** Standing column of light (draft, warning, checkpoint, hand marker). */
export function column(color, r, h, rays = true) { const m = new T.Mesh(new T.CylinderGeometry(r, r, h, 22, 1, true).translate(0, h / 2, 0), glowMat(color, rays ? "float a=pow(1.-u.y,1.2)*(.35+.65*pow(.5+.5*sin(u.x*44.+sin(u.y*5.-t*3.)*1.6),2.));a*=.6+.4*sin(u.y*24.-t*9.);gl_FragColor=vec4(c*a*k*.7,1.);" : "float a=pow(1.-u.y,1.6)*smoothstep(0.,.3,u.y)*e*e*1.5;gl_FragColor=vec4(c*a*k,1.);")); m.renderOrder = 6; return m; }
export const glow = (color, s = 1, k = 1) => { const m = new T.Sprite(glowSprite(color, k)); m.scale.setScalar(s); m.renderOrder = 7; return m; };
let dotTex; const sprites = new Map();
function glowSprite(color, k) { if (!dotTex) { const c2 = document.createElement("canvas"); c2.width = c2.height = 64; const g = c2.getContext("2d"), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, "#fff"); q.addColorStop(0.25, "rgba(255,255,255,.5)"); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.fillRect(0, 0, 64, 64); dotTex = new T.CanvasTexture(c2); } const key = color + k; if (!sprites.has(key)) sprites.set(key, new T.SpriteMaterial({ map: dotTex, color, opacity: k, blending: T.AdditiveBlending, depthWrite: false, fog: false })); return sprites.get(key); }
export { glowMat, clamp };
