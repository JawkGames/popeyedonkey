// Sky painted once into a cube map (background, reflections and ambient light come from the same picture), the sea,
// far islands and ships, drifting clouds, the lamp beam and the weather.
import { T, scene, renderer, camera, hemi, sun, GFX } from "./core.js";
import { uni, clay } from "./clay.js";
import { shape } from "./models.js";
import { paintGeo, block, merge, cyl, cone } from "./parts.js";
import { random, TAU } from "../sim/util.js";

const NOISE = `float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}`;
const dome = new T.Mesh(new T.SphereGeometry(400, 48, 32), new T.ShaderMaterial({
  side: T.BackSide, depthWrite: false, depthTest: false,
  uniforms: { top: { value: new T.Color() }, mid: { value: new T.Color() }, low: { value: new T.Color() }, sunC: { value: new T.Color() }, sunD: { value: new T.Vector3() }, cc: { value: new T.Color() }, cd: { value: new T.Color() }, p: { value: new T.Vector4() }, aurora: { value: 0 } },
  vertexShader: "varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader: `varying vec3 d;uniform vec3 top,mid,low,sunC,sunD,cc,cd;uniform vec4 p;uniform float aurora;${NOISE}
  void main(){vec3 v=normalize(d);float h=v.y;vec3 c=mix(low,mid,smoothstep(-.02,.26,h));c=mix(c,top,smoothstep(.16,.85,h));
   float s=max(dot(v,sunD),0.);c+=sunC*(pow(s,6.)*.22+pow(s,48.)*.4)*p.x;
   float st=0.;for(int i=0;i<2;i++){vec3 g=v*(i==0?70.:120.),id=floor(g);float r=hash(id+3.);vec3 o=vec3(hash(id+11.),hash(id+23.),hash(id+37.))*.6+.2;st+=step(.93,r)*smoothstep(i==0?.17:.13,.02,length(fract(g)-o))*(.4+r*hash(id+51.));}c+=vec3(.9,.95,1.)*st*1.5*smoothstep(.02,.2,h)*p.z*(1.-smoothstep(.0,.7,s));
   if(aurora>0.){for(int i=0;i<3;i++){float k=float(i);float a=atan(v.x,v.z)+k*.9;float w=fbm(vec3(a*2.2+k*3.,h*1.6,k))*1.1;float b=smoothstep(.12+w*.3,.2+w*.3,h)*(1.-smoothstep(.2+w*.3,.75+w*.2,h));float r=.55+.45*sin(a*34.+w*22.);c+=mix(vec3(.1,.95,.6),vec3(.45,.3,1.),smoothstep(.2,.7,h))*b*r*.34*smoothstep(.35,.75,fbm(vec3(a*1.4,k*5.,1.)));}}
   vec3 q=vec3(v.x,v.y*2.7,v.z)*2.6;float n=fbm(q+fbm(q*1.7)*.7);float m=smoothstep(.62-p.y*.26,.86-p.y*.2,n)*smoothstep(-.02,.1,h)*(1.-smoothstep(.55,.95,h)*.6);
   float lit=clamp(fbm(q+sunD*.35)-n+.55,0.,1.);vec3 cl=mix(cd,cc,smoothstep(.3,.75,lit));cl+=sunC*pow(s,8.)*.5*p.x;c=mix(c,cl,m*.92);
   c+=sunC*smoothstep(.9988,.9994,s)*2.2*step(.4,p.x);c=mix(c,low,smoothstep(.05,-.04,h));gl_FragColor=vec4(c,1.);}`,
}));
const box = new T.Scene(); box.add(dome);
const cube = new T.WebGLCubeRenderTarget(768, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, type: T.HalfFloatType });
const eye = new T.CubeCamera(1, 900, cube), pmrem = new T.PMREMGenerator(renderer);
let envRT = null;

// ---- sea ----------------------------------------------------------------------------------------
function ripples() { // tiling height field from a few waves → normal map
  const n = 256, h = new Float32Array(n * n), r = random(9), px = new Uint8Array(n * n * 4);
  for (let k = 0; k < 46; k++) { const a = Math.round(r.range(-9, 9)), b = Math.round(r.range(-9, 9)), f = Math.hypot(a, b); if (f < 1.5) continue; const ph = r() * TAU, g = 1 / f ** 1.25; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const w = Math.sin(((a * x + b * y) / n) * TAU + ph); h[y * n + x] += g * (1 - Math.abs(w)) ** 1.6; } }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, dx = h[y * n + ((x + 1) % n)] - h[y * n + ((x + n - 1) % n)], dy = h[((y + 1) % n) * n + x] - h[((y + n - 1) % n) * n + x]; px[i * 4] = 128 - dx * 330; px[i * 4 + 1] = 128 - dy * 330; px[i * 4 + 2] = Math.min(255, h[i] * 60); px[i * 4 + 3] = 255; }
  const t = new T.DataTexture(px, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
const seaU = { map: { value: null }, sky: { value: cube.texture }, deep: { value: new T.Color() }, shallow: { value: new T.Color() }, foam: { value: new T.Color() }, sunC: { value: new T.Color() }, sunD: { value: new T.Vector3() }, fog: { value: new T.Color() }, t: uni.uTime, R: { value: 4 }, rage: { value: 0 }, ring: { value: 1 }, fogD: uni.uFogD };
const sea = new T.Mesh(new T.CircleGeometry(420, 96, 0, TAU).rotateX(-Math.PI / 2), new T.ShaderMaterial({
  uniforms: seaU,
  vertexShader: "varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}",
  fragmentShader: `varying vec3 w;uniform sampler2D map;uniform samplerCube sky;uniform vec3 deep,shallow,foam,sunC,sunD,fog,fogD;uniform float t,R,rage,ring;
  void main(){vec3 V=cameraPosition-w;float dist=length(V);V/=dist;float r=length(w.xz);vec2 u=w.xz;
   vec3 a=texture2D(map,u*.045+vec2(t*.012,t*.017)).xyz,b=texture2D(map,u*.11-vec2(t*.026,-t*.012)).xyz,c=texture2D(map,u*.012+vec2(-t*.004,t*.003)).xyz;
   vec2 n=(a.xy-.5)*1.1+(b.xy-.5)*.8+(c.xy-.5)*1.2;n*=(1.+rage)*mix(1.,.25,smoothstep(20.,190.,dist));vec3 N=normalize(vec3(n.x,1.,n.y));
   float fr=.03+.97*pow(1.-max(dot(N,V),0.),5.);vec3 Rf=reflect(-V,N);Rf.y=abs(Rf.y)+.02;vec3 rf=textureCube(sky,Rf).rgb;
   float hgt=a.z*.6+b.z*.4;float near=exp(-(r-R)*.09);vec3 col=mix(deep,shallow,clamp(near*.75+hgt*.32*(1.-smoothstep(30.,120.,dist)),0.,1.));col+=shallow*pow(max(dot(V,-normalize(vec3(sunD.x,0.,sunD.z))),0.),3.)*hgt*.35;
   col=mix(col,rf,clamp(fr*.95,0.,.92));float sp=pow(max(dot(N,normalize(V+sunD)),0.),260.);col+=sunC*sp*3.;
   float wave=sin((r-R)*2.1-t*1.7+a.z*5.)*.5+.5;float fo=smoothstep(3.4,0.,r-R-.2+b.z*1.5)*smoothstep(.35,.8,wave*.7+hgt*.6)+smoothstep(1.,.0,r-R+.1-a.z*.7);
   fo+=smoothstep(.80,1.02,hgt+rage*.22)*(.35+rage*.5)*(1.-smoothstep(40.,130.,dist));col=mix(col,foam,clamp(fo*ring,0.,1.)*.9);
   col=mix(col,fog,smoothstep(fogD.x*1.3,fogD.y*1.35,dist));gl_FragColor=vec4(col,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`,
}));
sea.renderOrder = -5; sea.frustumCulled = false;

// ---- far scenery ----------------------------------------------------------------------------------
const far = new T.Group(), farMat = clay({ env: 0.5 }), islands = [], ships = [];
let ready = false;
function scenery() {
  const r = random(31), R = ["rock1", "rock2", "rock3"];
  for (let i = 0; i < 11; i++) {
    const g = new T.Group(), a = (i / 11) * TAU + r.range(-0.15, 0.15), d = r.range(62, 150), n = r.int(2, 4);
    for (let k = 0; k < n; k++) { const m = new T.Mesh(shape(r.pick(R)), farMat); m.scale.set(r.range(7, 15), r.range(6, 17), r.range(7, 13)); m.position.set(r.range(-9, 9), -1, r.range(-6, 6)); m.rotation.y = r() * TAU; g.add(m); }
    if (i % 4 === 1) { const l = new T.Mesh(smallTower(), farMat); l.position.y = 9; l.scale.setScalar(1.5); g.add(l); g.userData.lamp = l; }
    g.position.set(Math.sin(a) * d, 0, Math.cos(a) * d); far.add(g); islands.push(g);
  }
  for (let i = 0; i < 5; i++) { const s = new T.Mesh(ship(i), farMat); s.userData = { a: r() * TAU, d: r.range(34, 95), v: r.range(0.006, 0.015) * r.sign(), k: r() * 9 }; s.scale.setScalar(r.range(1.1, 1.9)); far.add(s); ships.push(s); }
}
const smallTower = () => merge([paintGeo(new T.CylinderGeometry(0.9, 1.3, 7, 12), "#efe9dd", {}), paintGeo(new T.CylinderGeometry(1.02, 1.1, 1.4, 12).translate(0, 0.6, 0), "#c8402f"), paintGeo(new T.CylinderGeometry(1.25, 1.25, 0.25, 12).translate(0, 3.6, 0), "#3a3f49"), paintGeo(new T.CylinderGeometry(0.6, 0.6, 1.1, 10).translate(0, 4.2, 0), "#ffe9a8", { glow: 1 }), paintGeo(new T.ConeGeometry(0.95, 0.9, 12).translate(0, 5.2, 0), "#c8402f")]);
function ship(i) {
  const hull = new T.CylinderGeometry(1, 0.62, 1, 14, 1).scale(2.6, 0.9, 0.85), sail = (x, h, w, c) => paintGeo(bulge(w, h).translate(x, 0.9 + h / 2, 0), c, { rough: 0.9 });
  const c = ["#f6efe0", "#e8604a", "#f4d9a0", "#f3f3f0", "#7fb8c8"][i];
  return merge([paintGeo(hull, i % 2 ? "#5b3a26" : "#2f3f5c", { rough: 0.6 }), paintGeo(new T.CylinderGeometry(0.07, 0.09, 5, 6).translate(0.5, 2.6, 0), "#6b4a30"), sail(0.5, 2.4, 2.4, c), sail(0.5, 1.2, 1.7, c).translate(0, 2.5, 0), paintGeo(new T.CylinderGeometry(0.06, 0.08, 3.6, 6).translate(-1.3, 2, 0), "#6b4a30"), sail(-1.3, 1.9, 1.8, c)]);
}
function bulge(w, h) { const g = new T.PlaneGeometry(w, h, 6, 5), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.45 * Math.cos((p.getX(i) / w) * 3) * Math.cos((p.getY(i) / h) * 2.4)); g.computeVertexNormals(); const b = g.clone(); b.index.array.reverse?.(); return merge([paintGeo(g, "#fff"), flip(b)]); }
function flip(g) { const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); return paintGeo(g, "#fff"); }

// ---- clouds: soft billboards around the tower ---------------------------------------------------------
function puffTexture() {
  const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d"), r = random(77);
  const blob = (x, y, s, a, col) => { const q = g.createRadialGradient(x, y, 0, x, y, s); q.addColorStop(0, col + a + ")"); q.addColorStop(0.5, col + a * 0.55 + ")"); q.addColorStop(1, col + "0)"); g.fillStyle = q; g.fillRect(x - s, y - s, s * 2, s * 2); };
  for (let i = 0; i < 70; i++) { const u = r.range(-1, 1), x = 256 + u * 170, top = 1 - u * u; blob(x, 168 - r() * 92 * top, r.range(26, 56) * (0.5 + top * 0.6), 0.34, "rgba(120,120,120,"); }
  for (let i = 0; i < 80; i++) { const u = r.range(-1, 1), x = 250 + u * 160, top = 1 - u * u; blob(x - 6, 146 - r() * 92 * top, r.range(18, 42) * (0.5 + top * 0.6), 0.3, "rgba(255,255,255,"); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; return t;
}
let clouds = null;
const cloudU = { map: { value: null }, a: { value: new T.Color() }, b: { value: new T.Color() }, fog: { value: new T.Color() } };
function makeClouds() {
  cloudU.map.value = puffTexture();
  const n = 26, g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 0.5); g.index = q.index; g.attributes.position = q.attributes.position; g.attributes.uv = q.attributes.uv;
  const o = new Float32Array(n * 4), r = random(5); for (let i = 0; i < n; i++) o.set([(i / n) * TAU + r.range(-0.2, 0.2), r.range(-30, 34), r.range(11, 48), r.range(9, 24)], i * 4);
  g.setAttribute("o", new T.InstancedBufferAttribute(o, 4)); g.instanceCount = n;
  clouds = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...cloudU, t: uni.uTime, y: { value: 0 }, dens: { value: 1 }, R: seaU.R },
    vertexShader: "attribute vec4 o;uniform float t,y,R;varying vec2 u;varying float f;void main(){u=uv;float a=o.x+t*.006*(1.+20./o.z);float h=mod(o.y-y+34.,68.)-34.+y;vec3 p=vec3(sin(a)*(R+o.z),h,cos(a)*(R+o.z));vec4 m=viewMatrix*vec4(p,1.);m.xy+=position.xy*o.w;f=smoothstep(9.,17.,-m.z)*(1.-smoothstep(24.,33.,abs(h-y)))*smoothstep(17.,29.,-m.z+0.);gl_Position=projectionMatrix*m;}",
    fragmentShader: "uniform sampler2D map;uniform vec3 a,b;uniform float dens;varying vec2 u;varying float f;void main(){vec4 c=texture2D(map,u);float k=c.a*f*dens*.8;if(k<.01)discard;gl_FragColor=vec4(mix(b,a,c.r),k);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}" }));
  clouds.frustumCulled = false; clouds.renderOrder = 4;
}
// ---- lamp beam ---------------------------------------------------------------------------------------
const beamMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { c: { value: new T.Color("#ffe9a8") }, k: { value: 0.4 } }, vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "uniform vec3 c;uniform float k;varying vec2 u;void main(){float s=1.-abs(u.y*2.-1.);gl_FragColor=vec4(c*k*s*s*pow(1.-u.x,1.4),1.);}" });
function fan() { const g = new T.BufferGeometry(), L = 90, a = 5.5; g.setAttribute("position", new T.Float32BufferAttribute([0, 0.7, 0, 0, -0.7, 0, 0, a, L, 0, -a, L, 0.7, 0, 0, -0.7, 0, 0, a, 0, L, -a, 0, L], 3)); g.setAttribute("uv", new T.Float32BufferAttribute([0, 1, 0, 0, 1, 1, 1, 0, 0, 1, 0, 0, 1, 1, 1, 0], 2)); g.setIndex([0, 1, 2, 1, 3, 2, 4, 5, 6, 5, 7, 6]); return g; }
export const beam = new T.Group(); { const f = fan(); const a = new T.Mesh(f, beamMat), b = new T.Mesh(f, beamMat); b.rotation.y = Math.PI; for (const m of [a, b]) { m.frustumCulled = false; m.renderOrder = 6; } beam.add(a, b); }
// ---- weather -----------------------------------------------------------------------------------------
const W = { kind: "", mesh: null, u: { t: uni.uTime, y: { value: 0 }, a: { value: 0 }, c: { value: new T.Color() }, R: seaU.R, wind: { value: 0 } } };
const FALL = { rain: [520, "vec2(.018,.75)", "vec3(sin(id*3.)*.4+wind*1.2,-17.-fract(id)*6.,0.)", "#cfe4f5", 0.42], snow: [300, "vec2(.07,.07)", "vec3(sin(t*.7+id)*.8,-1.7-fract(id),cos(t*.6+id)*.6)", "#ffffff", 0.9], motes: [90, "vec2(.045,.045)", "vec3(sin(t*.3+id)*.6,.35+fract(id)*.4,cos(t*.4+id)*.5)", "#fff3c8", 0.55], ember: [150, "vec2(.06,.06)", "vec3(sin(t*.5+id)*.9,.9+fract(id),cos(t*.5+id)*.8)", "#ff9ad8", 0.85], smoke: [90, "vec2(.05,.05)", "vec3(sin(t*.4+id)*.7,.8+fract(id)*.6,cos(t*.4+id)*.6)", "#ffd08a", 0.7] };
function weather(kind) {
  if (W.mesh) { scene.remove(W.mesh); W.mesh.geometry.dispose(); W.mesh.material.dispose(); W.mesh = null; }
  const f = FALL[kind]; if (!f) return;
  const n = f[0], q = new T.PlaneGeometry(1, 1), g = new T.InstancedBufferGeometry(), r = random(3), o = new Float32Array(n * 4);
  g.index = q.index; g.attributes.position = q.attributes.position; g.attributes.uv = q.attributes.uv;
  for (let i = 0; i < n; i++) o.set([r.range(-1.25, 1.25), r() * 28, r.range(0.6, 9), i * 1.618], i * 4);
  g.setAttribute("o", new T.InstancedBufferAttribute(o, 4)); g.instanceCount = n;
  W.u.c.value.set(f[3]);
  W.mesh = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: kind === "rain" || kind === "snow" ? T.NormalBlending : T.AdditiveBlending, uniforms: W.u,
    vertexShader: `attribute vec4 o;uniform float t,y,a,R,wind;varying vec2 u;varying float f;void main(){u=uv;float id=o.w;vec3 v=${f[1] ? f[2] : ""};float h=mod(o.y+v.y*t-y+14.,28.)-14.+y;float ang=a+o.x*.9${kind === "rain" ? "+wind*(h-y)*-.02" : "+v.x*.03"};float r=R+o.z;vec3 p=vec3(sin(ang)*r,h,cos(ang)*r);vec4 m=viewMatrix*vec4(p,1.);vec2 sz=${f[1]};m.xy+=position.xy*sz${kind === "rain" ? "+vec2(position.y*wind*.09,0.)" : "*(1.+.6*sin(id*7.))"};f=(1.-smoothstep(10.,14.,abs(h-y)))*${kind === "motes" || kind === "ember" || kind === "smoke" ? "(.5+.5*sin(t*2.+id*5.))" : "1."};gl_Position=projectionMatrix*m;}`,
    fragmentShader: `uniform vec3 c;varying vec2 u;varying float f;void main(){float d=${kind === "rain" ? "1.-abs(u.x*2.-1.)" : "smoothstep(.5,.1,length(u-.5))"};gl_FragColor=vec4(c,d*f*${f[4]});\n#include <colorspace_fragment>\n}` }));
  W.mesh.frustumCulled = false; W.mesh.renderOrder = 5; scene.add(W.mesh);
}
// ---- public --------------------------------------------------------------------------------------------
export const sky = {
  lift: 0,
  init() { seaU.map.value = ripples(); scenery(); makeClouds(); scene.add(sea, far, clouds); ready = true; },
  use(th, R) {
    const s = th.sky, l = th.light, u = dome.material.uniforms, D = new T.Vector3(Math.sin(s.az) * Math.cos(s.el), Math.sin(s.el), Math.cos(s.az) * Math.cos(s.el)).multiply(new T.Vector3(-1, 1, -1)); // the sun stands behind the tower
    for (const [k, v] of [["top", s.top], ["mid", s.mid], ["low", s.low], ["sunC", s.sun], ["cc", s.cloudCol], ["cd", s.cloudDark]]) u[k].value.set(v);
    u.sunD.value.copy(D); u.p.value.set(s.glow, s.cloud, s.stars, 0); u.aurora.value = s.aurora || 0;
    const tm = renderer.toneMapping; renderer.toneMapping = T.NoToneMapping; eye.update(renderer, box); renderer.toneMapping = tm;
    envRT?.dispose(); envRT = pmrem.fromCubemap(cube.texture);
    scene.background = cube.texture; scene.environment = envRT.texture; scene.environmentIntensity = l.env; renderer.toneMappingExposure = l.exposure;
    sun.color.set(l.sun); sun.intensity = l.power; hemi.color.set(l.hemi); hemi.groundColor.set(l.ground); hemi.intensity = l.amb;
    uni.uRim.value.set(l.rim); uni.uFogA.value.set(th.fog.a); uni.uFogB.value.set(th.fog.b); uni.uFogD.value.set(th.fog.near, th.fog.far, th.fog.max);
    seaU.deep.value.set(th.sea.deep); seaU.shallow.value.set(th.sea.shallow); seaU.foam.value.set(th.sea.foam); seaU.sunC.value.set(s.sun).multiplyScalar(s.glow); seaU.sunD.value.copy(D); seaU.fog.value.set(s.low).lerp(new T.Color(th.fog.a), 0.4); seaU.R.value = R; seaU.ring.value = th.ring ?? 1; seaU.rage.value = th.weather === "rain" ? 0.9 : 0;
    cloudU.a.value.set(s.cloudCol); cloudU.b.value.set(s.cloudDark).lerp(new T.Color(s.mid), 0.4); clouds.material.uniforms.dens.value = 0.35 + s.cloud * 0.75;
    beamMat.uniforms.c.value.set(th.lamp); beam.userData.night = th.night; weather(th.weather);
  },
  /** y = level of the water, a = camera angle, top = height of the lamp */
  update(dt, { y, a, look, wind = 0, beamAngle = 0, top = 0, power = 1 }) {
    if (!ready) return;
    uni.uTime.value += dt; uni.uSea.value = y; sea.position.y = y; far.position.y = y;
    for (const s of ships) { const o = s.userData; o.a += o.v * dt; s.position.set(Math.sin(o.a) * o.d, Math.sin(uni.uTime.value * 0.9 + o.k) * 0.22, Math.cos(o.a) * o.d); s.rotation.set(Math.sin(uni.uTime.value * 0.7 + o.k) * 0.05, o.a + (o.v > 0 ? 0 : Math.PI), Math.sin(uni.uTime.value * 0.8 + o.k) * 0.06); }
    clouds.material.uniforms.y.value = look; W.u.y.value = look; W.u.a.value = a; W.u.wind.value += (wind - W.u.wind.value) * Math.min(1, dt * 2);
  },
  shakeSea(v) { seaU.rage.value = v; },
};
