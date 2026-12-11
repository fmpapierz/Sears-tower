// Sears Tower: the tower from the Robot Race track model, on its own, with its dimensions and a ruler.
// Built in "tube units" exactly as in the track model (main.js), then scaled to millimetres:
// one model unit is 150 mm and the tower stands at 0.92 of full size, so one tube is 138 mm square.
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { CSS2DRenderer, CSS2DObject } from "three/examples/jsm/renderers/CSS2DRenderer.js";
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";

const K = 150 * 0.92;                 // mm per tube unit
const UH = 15 / 110;                  // tube units per floor
const TH = [[50, 110, 66], [90, 110, 90], [66, 90, 50]];   // floors of each tube: TH[column x][row z]
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const $ = id => document.getElementById(id);

/* ---------------- saved options ---------------- */
const KEY = "sears_tower_v1";
const ST = Object.assign({ units: "mm", groups: {}, hidden: [], off: null, names: false, faded: true, flat: false, snap: true, dims: true, mode: "part", sel: null, cam: null, meas: [], ruler: false, panel: null, openG: [] }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })());
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch (e) { } };
let saveDue = false; const saveSoon = () => { saveDue = true; };
setInterval(() => { if (saveDue) { saveDue = false; save(); } }, 700);
addEventListener("pagehide", save); document.addEventListener("visibilitychange", () => { if (document.hidden) save(); });

/* ---------------- units ---------------- */
const frac16 = v => { let whole = Math.floor(v), n = Math.round((v - whole) * 16); if (n === 16) { whole++; n = 0; } if (!n) return { whole, f: "" }; let d = 16; while (n % 2 === 0) { n /= 2; d /= 2; } return { whole, f: `${n}/${d}` }; };
const fmt = mm => {
  const u = ST.units;
  if (u === "mm") { const r = Math.round(mm * 10) / 10; return (Number.isInteger(r) ? r.toFixed(0) : r.toFixed(1)) + " mm"; }
  if (u === "cm") return (Math.round(mm) / 10).toFixed(1) + " cm";
  if (u === "in") return (mm / 25.4).toFixed(2) + "″";
  const tin = mm / 25.4, ft = Math.floor((tin + 1 / 32) / 12), rest = tin - ft * 12, q = frac16(Math.max(0, rest));
  const ins = q.whole + (q.f ? " " + q.f : "");
  return ft ? `${ft}′ ${ins}″` : `${ins}″`;
};

/* ---------------- renderer, scene, cameras ---------------- */
const app = $("app");
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const SZ = () => [Math.max(1, app.clientWidth || innerWidth), Math.max(1, app.clientHeight || innerHeight)];
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
app.appendChild(renderer.domElement); renderer.domElement.id = "gl";
const labels = new CSS2DRenderer(); labels.domElement.id = "labels"; app.appendChild(labels.domElement);

const scene = new THREE.Scene();
const persp = new THREE.PerspectiveCamera(38, 1, 10, 60000);
const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, -60000, 60000);
let cam = persp;
const controls = new OrbitControls(persp, renderer.domElement);
controls.enableDamping = true; controls.dampingFactor = 0.12; controls.rotateSpeed = 0.8; controls.zoomSpeed = 1.1;
controls.minDistance = 150; controls.maxDistance = 20000; controls.maxPolarAngle = Math.PI * 0.499;
controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
controls.screenSpacePanning = true;

scene.add(new THREE.HemisphereLight(0xf4f7ff, 0xc9c2b5, 1.15));
const sun = new THREE.DirectionalLight(0xffffff, 2.1); sun.position.set(1800, 3600, 2400); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -1700, right: 1700, top: 1700, bottom: -1700, near: 100, far: 9000 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 2;
scene.add(sun, sun.target);
const fill = new THREE.DirectionalLight(0xdfe8ff, 0.55); fill.position.set(-2500, 1200, -1500); scene.add(fill);

// the table: a light round plate with a faint 100 mm grid
{ const g = new THREE.Mesh(new THREE.CircleGeometry(2600, 96), new THREE.MeshStandardMaterial({ color: 0xe9e4da, roughness: 0.95 }));
  g.rotation.x = -Math.PI / 2; g.receiveShadow = true; g.name = "table"; scene.add(g);
  const grid = new THREE.GridHelper(5000, 50, 0xc9c1b3, 0xd9d2c6); grid.position.y = 0.5; grid.material.transparent = true; grid.material.opacity = 0.7; scene.add(grid); }

/* ---------------- the tower (as in the track model) ---------------- */
const M = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.6, metalness: 0.1 }, o));
const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
const mesh = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; return o; };
const box = (w, h, d, c) => mesh(new THREE.BoxGeometry(w, h, d), typeof c === "number" ? M(c) : c);
const cyl = (r, h, c, seg = 12) => mesh(new THREE.CylinderGeometry(r, r, h, seg), typeof c === "number" ? M(c) : c);
const tw = new THREE.Group(); tw.name = "sears"; scene.add(tw);
{
  const BANDS = [29, 31, 64, 66, 88, 90, 104, 108], cv = document.createElement("canvas"); cv.width = 128; cv.height = 2048; const q = cv.getContext("2d");
  let sd = 90211; const rn = () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296);
  q.fillStyle = "#0b0c0e"; q.fillRect(0, 0, 128, 2048); const fh = 2048 / 110;
  for (let f = 0; f < 110; f++) { const y = 2048 - (f + 1) * fh, mech = BANDS.some((b, k) => k % 2 === 0 && f >= b && f < BANDS[k + 1]);
    if (mech) { q.fillStyle = "#050607"; q.fillRect(0, y, 128, fh); q.fillStyle = "#1b1e22"; for (let k = 0; k < 5; k++) q.fillRect(0, y + k * fh / 5, 128, 1); continue; }
    for (let i = 0; i < 5; i++) { const lit = rn() < 0.07; q.fillStyle = lit ? "#f3d68a" : ["#3a3f47", "#454b55", "#34383f", "#4d545f"][Math.floor(rn() * 4)]; q.fillRect(i * 25.6 + 3, y + fh * 0.34, 19.6, fh * 0.58); if (!lit) { q.fillStyle = "rgba(150,170,190,.1)"; q.fillRect(i * 25.6 + 3, y + fh * 0.34, 19.6, fh * 0.2); } } }
  q.fillStyle = "#08090a"; for (let i = 0; i <= 5; i++) q.fillRect(i * 25.6 - 1.5, 0, 3, 2048);
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  const roofM = M(0x1b1d21, { roughness: 0.8 });
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const fl = TH[i][j], h = fl * UH, t = tx.clone(); t.needsUpdate = true; t.repeat.set(1, fl / 110); t.wrapS = THREE.RepeatWrapping;
    const sm = new THREE.MeshStandardMaterial({ map: t, metalness: 0.55, roughness: 0.32 }), bg = new THREE.BoxGeometry(1.0, h, 1.0), uv = bg.attributes.uv;
    [0, 1, 4, 5].forEach((f, k) => { for (let v = f * 4; v < f * 4 + 4; v++) uv.setX(v, uv.getX(v) + k); });
    const tube = at(mesh(bg, [sm, sm, roofM, roofM, sm, sm]), i - 1, h / 2, j - 1); tube.userData.part = `tube-${i}${j}`; tw.add(tube);
    const cap = at(box(0.9, 0.05, 0.9, 0x2b2e33), i - 1, h + 0.025, j - 1); cap.userData.part = `tube-${i}${j}`; tw.add(cap);
    if (fl < 110) { const bx = at(box(0.34, 0.12, 0.3, 0x3a3e44), i - 1 + 0.15, h + 0.1, j - 1 - 0.12); bx.userData.part = `tube-${i}${j}`; tw.add(bx); }
  }
  tw.add(at(box(3.06, 0.16, 3.06, 0x17191c), 0, 0.08, 0));
  for (const sx of [-1, 1]) tw.add(at(box(0.5, 0.3, 1.5, 0x4a5057), sx * 1.7, 0.15, 0));
  const top = 110 * UH; tw.add(at(box(0.6, 0.16, 0.5, 0x34383e), 0, top + 0.13, -0.15), at(box(0.3, 0.1, 0.3, 0x4a4f56), 0, top + 0.1, 0.3));
  for (const [x, hm] of [[-0.22, 2.75], [0.22, 2.45]]) {
    tw.add(at(cyl(0.07, 0.5, 0x2a2d32, 10), x, top + 0.25, 0));
    for (let k = 0; k < 6; k++) { const y0 = top + 0.5 + k * (hm - 0.5) / 6, r = 0.045 - k * 0.005; tw.add(at(cyl(r, (hm - 0.5) / 6, k % 2 ? 0xd9372b : 0xf2f2ee, 8), x, y0 + (hm - 0.5) / 12, 0)); }
    for (const dy of [hm, hm * 0.55]) tw.add(at(mesh(new THREE.SphereGeometry(0.05, 10, 8), M(0x7a1512, { roughness: 0.4, emissive: 0x5a0a06 })), x, top + dy, 0));
  }
  for (const o of tw.children) if (!o.userData.part) { const p = o.position; o.userData.part = p.y < 0.4 ? "base" : (o.geometry.type === "BoxGeometry" ? "tube-11" : "ant"); }
  tw.scale.setScalar(K);
}
tw.updateMatrixWorld(true);

/* corners and edges to snap the ruler to: every box's 8 corners and 12 edges; the masts' tips and feet */
const SNAPV = [], SNAPE = [];
tw.traverse(o => {
  if (!o.isMesh) return; const g = o.geometry;
  if (g.type === "BoxGeometry") { const { width: w, height: h, depth: d } = g.parameters, c = [];
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) c.push(V(sx * w / 2, sy * h / 2, sz * d / 2).applyMatrix4(o.matrixWorld));
    SNAPV.push(...c); for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) { const dif = (a ^ b); if (dif === 1 || dif === 2 || dif === 4) SNAPE.push([c[a], c[b]]); } }
  else if (g.type === "CylinderGeometry") { const h = g.parameters.height; SNAPV.push(V(0, h / 2, 0).applyMatrix4(o.matrixWorld), V(0, -h / 2, 0).applyMatrix4(o.matrixWorld)); }
});
const PICK = []; tw.traverse(o => { if (o.isMesh) PICK.push(o); }); const TOWER = PICK.slice();
const tableMesh = scene.getObjectByName("table"); PICK.push(tableMesh);

/* ---------------- dimensions ---------------- */
const GROUPS = [
  { id: "base", name: "Base", color: "#1f6feb", on: true, about: "The black base plate under the tower. The two small blocks on its left and right sides are not counted." },
  { id: "heights", name: "Height to each step", color: "#d1242f", on: true, about: "From the table to the top of each step (the top of its tubes)." },
  { id: "tops", name: "Top of each step", color: "#1a7f37", on: true, about: "The flat top of every tube where a step ends, and the roof." },
  { id: "chain", name: "Step to step", color: "#8250df", on: false, about: "How much higher each step is than the one below it." },
  { id: "ant", name: "Antennas", color: "#b07a00", on: false, about: "The two masts: above the roof, and the tip of the tall one from the table." },
  { id: "plan", name: "Tower plan", color: "#0a7ea4", on: false, about: "The bundle of nine tubes seen from above (without the base plate)." },
  { id: "part", name: "Tube heights", color: "#d1242f", on: true, about: "", internal: true },
];
for (const g of GROUPS) if (ST.groups[g.id] === undefined) ST.groups[g.id] = g.on;
const TUBES = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) TUBES.push([i, j]);
const STEPS = [{ n: "Step 1", fl: 50 }, { n: "Step 2", fl: 66 }, { n: "Step 3", fl: 90 }, { n: "Roof", fl: 110 }];
const H = fl => fl * UH;
const ROW = ["back", "middle", "front"], COL = ["left", "middle", "right"];
const tubeName = (i, j) => (i === 1 && j === 1) ? "centre tube" : `${ROW[j]}-${COL[i]} tube`.replace("middle-middle", "centre");
const DIMS = [];
// a: measured point, b: measured point (tube units); off: where the dimension line sits, relative to a and b
const dim = (id, g, name, a, b, off = [0, 0, 0], o = {}) => DIMS.push(Object.assign({ id, g, name, a: V(...a), b: V(...b), off: V(...off) }, o));

// Base plate: 3.06 square, 0.16 thick
dim("base-w", "base", "Base width (left to right)", [-1.53, 0.16, 1.53], [1.53, 0.16, 1.53], [0, 0, 0.5]);
dim("base-d", "base", "Base depth (front to back)", [1.53, 0.16, 1.53], [1.53, 0.16, -1.53], [0.85, 0, 0]);
dim("base-t", "base", "Base thickness", [-1.53, 0, 1.53], [-1.53, 0.16, 1.53], [-0.32, 0, 0.32], { lab: "side" });
// heights from the table to each step
const HPOS = { 50: [[1.5, 1.5], [0.36, 0, 0.36]], 66: [[-1.5, 1.5], [-0.36, 0, 0.36]], 90: [[0.5, 1.5], [0, 0, 0.5]], 110: [[-1.5, 0.5], [-0.6, 0, 0]] };
for (const s of STEPS) { const [p, off] = HPOS[s.fl]; dim("h-" + s.fl, "heights", `${s.n} height (${s.fl} floors), from the table`, [p[0], 0, p[1]], [p[0], H(s.fl), p[1]], off); }
// step to step, chained on a line to the right
{ const L = [[0, [1.53, 0, 0]], [50, [1.5, H(50), 0.5]], [66, [1.5, H(66), -0.5]], [90, [1.5, H(90), 0]], [110, [0.5, H(110), 0]]], X = 2.75;
  for (let k = 1; k < L.length; k++) { const [f0] = L[k - 1], [f1, p1] = L[k], n0 = k === 1 ? "the table" : STEPS[k - 2].n;
    dim("c-" + f1, "chain", `${STEPS[k - 1].n} above ${n0}`, [X, f0 * UH, 0], [X, f1 * UH, 0], [0, 0, 0], { ext: [[V(...p1), V(X + 0.08, f1 * UH, 0)], ...(k === 1 ? [[V(...L[0][1]), V(X + 0.08, 0, 0)]] : [])] }); } }
// the top of every step: each tube's flat top, and the roof of the two tallest tubes together
const FIRST = { 50: "22", 66: "02", 90: "12" };   /* (every tube top is the same size: one tube per step is shown at first, the others are in the menu) */
for (const s of STEPS.slice(0, 3)) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
  if (TH[i][j] !== s.fl) continue; const def = FIRST[s.fl] === `${i}${j}`; const xc = i - 1, zc = j - 1, y = H(s.fl) + 0.06, sz = zc ? Math.sign(zc) : 1, sx = xc ? Math.sign(xc) : 1, tn = tubeName(i, j);
  dim(`t-${s.fl}-${i}${j}-w`, "tops", `${s.n} top, ${tn}: left to right`, [xc - 0.5, y, zc + sz * 0.5], [xc + 0.5, y, zc + sz * 0.5], [0, 0, sz * 0.2], { top: s.fl, def });
  dim(`t-${s.fl}-${i}${j}-d`, "tops", `${s.n} top, ${tn}: front to back`, [xc + sx * 0.5, y, zc + 0.5], [xc + sx * 0.5, y, zc - 0.5], [sx * 0.2, 0, 0], { top: s.fl, def });
}
{ const y = H(110) + 0.06;
  dim("t-110-w", "tops", "Roof, both tall tubes: left to right", [-1.5, y, 0.5], [0.5, y, 0.5], [0, 0, 0.25], { top: 110 });
  dim("t-110-d", "tops", "Roof: front to back", [-1.5, y, 0.5], [-1.5, y, -0.5], [-0.25, 0, 0], { top: 110 }); }
// antennas
dim("a-1", "ant", "Tall antenna, above the roof", [-0.22, H(110), 0], [-0.22, H(110) + 2.75, 0], [-0.55, 0, 0]);
dim("a-2", "ant", "Short antenna, above the roof", [0.22, H(110), 0], [0.22, H(110) + 2.45, 0], [0.55, 0, 0]);
dim("a-t", "ant", "Tip of the tall antenna, from the table", [-0.22, 0, 0], [-0.22, H(110) + 2.75, 0], [-2.55, 0, 0], { ext: [[V(-0.22, H(110) + 2.75, 0), V(-2.85, H(110) + 2.75, 0)], [V(-1.53, 0, 0), V(-2.85, 0, 0)]], noext: true });
// plan of the tubes
dim("p-w", "plan", "Nine tubes together: left to right", [-1.5, 0.17, 1.5], [1.5, 0.17, 1.5], [0, 0, 1.0]);
dim("p-d", "plan", "Nine tubes together: front to back", [-1.5, 0.17, 1.5], [-1.5, 0.17, -1.5], [-1.15, 0, 0]);
dim("p-t", "plan", "One tube", [0.5, 0.17, 1.5], [1.5, 0.17, 1.5], [0, 0, 0.75]);
/* one height line per tube, at its outer corner, for "tap a part" */
for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const xc = i - 1, zc = j - 1, fl = TH[i][j], st = STEPS.find(s => s.fl === fl);
  const sx = xc ? Math.sign(xc) : 1, sz = zc ? Math.sign(zc) : 1, cx = xc + sx * 0.5, cz = zc + sz * 0.5, far = (xc && zc) ? 0.36 : (xc || zc) ? 0.5 : 1.25;
  dim(`ph-${i}${j}`, "part", `${st.n} height (${fl} floors), ${tubeName(i, j)}, from the table`, [cx, 0, cz], [cx, H(fl), cz], [sx * far * (xc || !zc ? 1 : 0.4), 0, sz * far * (zc || !xc ? 1 : 0.4)], { parts: [`tube-${i}${j}`] }); }

for (const d of DIMS) { d.mm = d.a.distanceTo(d.b) * K; if (d.def === undefined) d.def = true;
  if (!d.parts) { const m = d.id.match(/^t-(\d+)-(\d)(\d)-/); d.parts = m ? [`tube-${m[2]}${m[3]}`] : d.id.startsWith("t-110") ? ["tube-01", "tube-11"] : d.id.startsWith("c-") ? TUBES.filter(t => TH[t[0]][t[1]] === +d.id.slice(2)).map(t => `tube-${t[0]}${t[1]}`) : d.g === "base" ? ["base"] : d.g === "ant" ? ["ant"] : []; } }
/* hidden: tapped away on the tower (a faded label stays to tap it back); off: unticked in the menu (gone altogether). The repeated tube tops start off. */
if (!Array.isArray(ST.off)) { ST.off = DIMS.filter(d => !d.def).map(d => d.id); ST.hidden = []; }

const dimRoot = new THREE.Group(); scene.add(dimRoot); const ray = new THREE.Raycaster();
const MATS = [], allLabels = [];
const lineMat = (color, w = 2.2) => { const m = new LineMaterial({ color: new THREE.Color(color), linewidth: w, transparent: true, depthTest: false, depthWrite: false }); m.resolution.set(...SZ()); MATS.push(m); return m; };
const segsObj = (pts, mat) => { const g = new LineSegmentsGeometry(); g.setPositions(pts.flatMap(p => [p.x, p.y, p.z])); const o = new LineSegments2(g, mat); o.renderOrder = 10; o.computeLineDistances(); return o; };

for (const d of DIMS) {
  const grp = GROUPS.find(g => g.id === d.g), s = (v) => v.clone().multiplyScalar(K);
  const A = s(d.a), B = s(d.b), O = s(d.off), p1 = A.clone().add(O), p2 = B.clone().add(O), pts = [];
  const dir = p2.clone().sub(p1).normalize(), on = O.length() > 1e-6 ? O.clone().normalize() : null;
  if (on && !d.noext) for (const [P, Q] of [[A, p1], [B, p2]]) { const gap = Math.min(8, O.length() * 0.15); pts.push(P.clone().addScaledVector(on, gap), Q.clone().addScaledVector(on, 12)); }
  if (d.ext) for (const [P, Q] of d.ext) pts.push(P.clone().multiplyScalar(K), Q.clone().multiplyScalar(K));
  pts.push(p1, p2);
  // ticks: architect's slashes at both ends
  let side = on || (Math.abs(dir.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0)); const sl = dir.clone().add(side).normalize().multiplyScalar(11);
  for (const P of [p1, p2]) pts.push(P.clone().sub(sl), P.clone().add(sl));
  const mat = lineMat(grp.color), obj = segsObj(pts, mat); obj.userData.dim = d; dimRoot.add(obj);
  const el = document.createElement("button"); el.className = "dl"; el.style.setProperty("--c", grp.color); el.type = "button";
  el.innerHTML = `<b></b><small></small>`; el.title = d.name;
  const wr = document.createElement("div"); wr.className = "dlw"; wr.appendChild(el); d.pri = { base: 0, heights: 1, part: 1, tops: 3, chain: 2, ant: 2, plan: 4 }[d.g];
  const lab = new CSS2DObject(wr); const mid = p1.clone().add(p2).multiplyScalar(0.5); if (d.lab === "side") mid.addScaledVector(on, 26); lab.position.copy(mid); dimRoot.add(lab);
  Object.assign(d, { obj, lab, el, mat, grp });
  let t0 = 0, x0 = 0, y0 = 0;
  el.addEventListener("pointerdown", e => { t0 = performance.now(); x0 = e.clientX; y0 = e.clientY; e.stopPropagation(); });
  el.addEventListener("pointerup", e => { e.stopPropagation(); if (!t0 || Math.hypot(e.clientX - x0, e.clientY - y0) > 12 || performance.now() - t0 > 700) return; t0 = 0; toggleDim(d); });
  el.addEventListener("touchstart", e => e.preventDefault(), { passive: false });
  allLabels.push(el);
}
const isHidden = d => ST.hidden.includes(d.id), isOff = d => ST.off.includes(d.id), shows = d => !isHidden(d) && !isOff(d);
const setShown = (d, on) => { ST.hidden = ST.hidden.filter(x => x !== d.id); ST.off = ST.off.filter(x => x !== d.id); if (!on) ST.off.push(d.id); else { ST.groups[d.g] = true; ST.dims = true; } };
const toggleDim = (d, force) => { const h = force === undefined ? !isHidden(d) : !force; ST.hidden = ST.hidden.filter(x => x !== d.id); if (h) ST.hidden.push(d.id); save(); applyDims(); toast(h ? `Hidden: ${d.name}. Tap its faded label to bring it back.` : `Showing: ${d.name}`); };
function applyDims() {
  for (const d of DIMS) {
    const hid = isHidden(d), part = ST.mode === "part";
    const on = ST.dims && (part ? !!ST.sel && d.parts.includes(ST.sel) : (!d.grp.internal && ST.groups[d.g] && !isOff(d)));
    d.obj.visible = on && !hid;
    d.lab.visible = on && (!hid || ST.faded);
    d.el.classList.toggle("ghost", hid);
    d.el.querySelector("b").textContent = fmt(d.mm);
    d.el.querySelector("small").textContent = ST.names ? d.name : "";
    d.el.classList.toggle("named", ST.names);
  }
  for (const m of meas) m.el.querySelector("b").textContent = fmt(m.a.distanceTo(m.b));
  setSel(ST.sel, true); renderMenu(); renderInfo(); renderRuler(); syncToolbar(); need();
}

/* ---------------- tap a part ---------------- */
const selMat = lineMat("#f0a500", 3); let selBox = null;
const partName = k => !k ? "" : k === "base" ? "Base" : k === "ant" ? "Antennas" : (() => { const i = +k[5], j = +k[6], st = STEPS.find(s => s.fl === TH[i][j]); return `${st.n} (${st.fl} floors), ${tubeName(i, j)}`; })();
function setSel(k, quiet) {
  if (k !== ST.sel) { ST.sel = k; save(); }
  if (selBox) { scene.remove(selBox); selBox.geometry.dispose(); selBox = null; }
  if (k && ST.mode === "part" && ST.dims) { const b = new THREE.Box3(); for (const o of TOWER) if (o.userData.part === k) b.expandByObject(o); b.expandByScalar(4);
    const c = []; for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) c.push(V(x, y, z)); const pts = [];
    for (let a = 0; a < 8; a++) for (let q = a + 1; q < 8; q++) { const f = a ^ q; if (f === 1 || f === 2 || f === 4) pts.push(c[a], c[q]); }
    selBox = segsObj(pts, selMat); selBox.renderOrder = 9; scene.add(selBox); }
  const h = $("hint"); if (h) { const show = ST.mode === "part" && ST.dims && !rulerOn; h.hidden = !show; h.innerHTML = k ? `<b>${partName(k)}</b><span>Tap another part, or the table to clear</span>` : `<b>Tap a part of the tower</b><span>to see its sizes</span>`; }
  if (!quiet) applyDims(); need();
}
function partTap(cx, cy) {
  ray.setFromCamera(ndc(cx, cy), cam); const hit = ray.intersectObjects(TOWER, false)[0], k = hit ? hit.object.userData.part : null;
  if (ST.mode !== "part") { if (!k) return; ST.mode = "part"; ST.dims = true; toast("Showing the sizes of the part you tapped. The Sizes button shows them all again."); }
  setSel(k === ST.sel && k ? k : k);
}

/* ---------------- ruler ---------------- */
const RCOL = "#ff6a00";
const meas = []; let rulerOn = false, pend = null, selected = null;
const rulerRoot = new THREE.Group(); scene.add(rulerRoot);
const dot = cls => { const e = document.createElement("div"); e.className = "rd " + (cls || ""); const o = new CSS2DObject(e); o.center.set(0.5, 0.5); return o; };
const snapDot = dot("snap"); snapDot.visible = false; scene.add(snapDot);
const pendDot = dot(); pendDot.visible = false; scene.add(pendDot);
const rubberMat = lineMat(RCOL, 2); rubberMat.dashed = true; rubberMat.dashSize = 20; rubberMat.gapSize = 14; rubberMat.needsUpdate = true;
let rubber = null;
const ndc = (cx, cy) => { const r = renderer.domElement.getBoundingClientRect(); return new THREE.Vector2((cx - r.left) / r.width * 2 - 1, -(cy - r.top) / r.height * 2 + 1); };
const toScreen = p => { const r = renderer.domElement.getBoundingClientRect(), v = p.clone().project(cam); return [(v.x + 1) / 2 * r.width + r.left, (1 - v.y) / 2 * r.height + r.top, v.z]; };
function pick(cx, cy, touch) {
  ray.setFromCamera(ndc(cx, cy), cam); const hits = ray.intersectObjects(PICK, false); const hit = hits[0];
  if (ST.snap) {
    const R = touch ? 30 : 16; let best = null, bd = R;
    for (const p of SNAPV) { const [x, y, z] = toScreen(p); if (z > 1) continue; const dd = Math.hypot(x - cx, y - cy); if (dd < bd && visibleFrom(p, hit)) { bd = dd; best = p; } }
    if (best) return { p: best.clone(), kind: "corner" };
    const R2 = touch ? 20 : 10; let be = null, bed = R2;
    for (const [a, b] of SNAPE) { const q = closestOnSeg(ray.ray, a, b); if (!q) continue; const [x, y, z] = toScreen(q); if (z > 1) continue; const dd = Math.hypot(x - cx, y - cy); if (dd < bed && visibleFrom(q, hit)) { bed = dd; be = q; } }
    if (be) return { p: be, kind: "edge" };
  }
  return hit ? { p: hit.point.clone(), kind: hit.object === tableMesh ? "table" : "face" } : null;
}
// a snap point counts only if it is not hidden far behind the surface under the finger
const visibleFrom = (p, hit) => { if (!hit) return true; const d = cam.position.distanceTo(p), dh = hit.distance; return d <= dh + 60; };
function closestOnSeg(r, a, b) { const tmp = new THREE.Vector3(), seg = new THREE.Vector3(); r.distanceSqToSegment(a, b, tmp, seg); return seg; }
function setRubber(a, b) { if (rubber) { rulerRoot.remove(rubber); rubber.geometry.dispose(); rubber = null; } if (a && b) { rubber = segsObj([a, b], rubberMat); rulerRoot.add(rubber); } }
const saveMeas = () => { ST.meas = meas.map(m => [m.a.toArray().map(v => Math.round(v * 100) / 100), m.b.toArray().map(v => Math.round(v * 100) / 100)]); save(); };
function addMeasure(a, b, quiet) {
  const mat = lineMat(RCOL, 3), obj = segsObj([a, b], mat); rulerRoot.add(obj);
  const da = dot(), db = dot(); da.position.copy(a); db.position.copy(b); rulerRoot.add(da, db);
  const el = document.createElement("button"); el.type = "button"; el.className = "dl ruler"; el.style.setProperty("--c", RCOL); el.innerHTML = "<b></b><small></small>";
  const wr = document.createElement("div"); wr.className = "dlw"; wr.appendChild(el);
  const lab = new CSS2DObject(wr); lab.position.copy(a).add(b).multiplyScalar(0.5); rulerRoot.add(lab);
  const m = { a, b, obj, da, db, lab, el, mat, pri: -1 }; meas.push(m); selected = m;
  el.addEventListener("pointerdown", e => e.stopPropagation()); el.addEventListener("pointerup", e => { e.stopPropagation(); selected = m; renderRuler(); markSel(); }); el.addEventListener("touchstart", e => e.preventDefault(), { passive: false });
  markSel(); if (!quiet) { saveMeas(); applyDims(); }
}
const markSel = () => { for (const m of meas) { m.el.classList.toggle("sel", m === selected); m.mat.linewidth = m === selected ? 4 : 3; } need(); };
function delMeasure(m) { for (const o of [m.obj, m.da, m.db, m.lab]) { rulerRoot.remove(o); if (o.element) o.element.remove(); } m.obj.geometry.dispose(); meas.splice(meas.indexOf(m), 1); saveMeas(); if (selected === m) selected = meas[meas.length - 1] || null; markSel(); renderRuler(); need(); }
function clearPending() { pend = null; pendDot.visible = false; setRubber(); }
function rulerTap(cx, cy, touch) {
  const r = pick(cx, cy, touch); if (!r) { toast("Tap on the tower or the table"); return; }
  if (!pend) { pend = r.p; pendDot.position.copy(pend); pendDot.visible = true; toast(`First point (${r.kind}). Now tap the second point.`); }
  else { addMeasure(pend, r.p); clearPending(); }
  renderRuler(); need();
}
function setRuler(on, quiet) { rulerOn = on; ST.ruler = on; save(); document.body.classList.toggle("rulerOn", on); if (!on) { clearPending(); snapDot.visible = false; } setSel(ST.sel, true); renderRuler(); syncToolbar(); need(); if (on && !quiet) toast("Ruler: tap two points. It snaps to corners and edges."); }
function renderRuler() {
  const p = $("rulerPanel"); if (!p) return; p.hidden = !rulerOn;
  const m = selected; let html = "";
  if (pend) html = `<div class="rh">Tap the second point</div>`;
  else if (!m) html = `<div class="rh">Tap a first point on the tower</div>`;
  if (m && !pend) { const d = m.b.clone().sub(m.a), hz = Math.hypot(d.x, d.z);
    html += `<div class="rv"><span class="big">${fmt(d.length())}</span><span class="rg"><span>Across <b>${fmt(hz)}</b></span><span>Up/down <b>${fmt(Math.abs(d.y))}</b></span><span>Left-right <b>${fmt(Math.abs(d.x))}</b></span><span>Front-back <b>${fmt(Math.abs(d.z))}</b></span></span></div>`; }
  html += `<div class="rb"><label class="sw"><input type="checkbox" id="snapT" ${ST.snap ? "checked" : ""}><i></i>Snap</label>${m && !pend ? `<button id="rDel" class="pill">Delete this one</button>` : ""}${meas.length ? `<button id="rClr" class="pill">Clear all (${meas.length})</button>` : ""}${pend ? `<button id="rCan" class="pill">Cancel</button>` : ""}<button id="rDone" class="pill strong">Done</button></div>`;
  p.innerHTML = html;
  $("snapT").onchange = e => { ST.snap = e.target.checked; save(); };
  if ($("rDel")) $("rDel").onclick = () => delMeasure(m);
  if ($("rClr")) $("rClr").onclick = () => { while (meas.length) delMeasure(meas[0]); };
  if ($("rCan")) $("rCan").onclick = () => { clearPending(); renderRuler(); need(); };
  $("rDone").onclick = () => setRuler(false);
}

/* taps on the 3D view (as against drags that turn it) */
{ const c = renderer.domElement; let down = null, multi = 0;
  for (const t of [c, labels.domElement]) t.addEventListener("touchstart", e => { if (e.target === c) e.preventDefault(); }, { passive: false });   /* no iOS magnifier, callout or selection on the 3D view */
  c.addEventListener("pointerdown", e => { multi++; down = multi === 1 ? { x: e.clientX, y: e.clientY, t: performance.now(), touch: e.pointerType !== "mouse" } : null; });
  const up = e => { multi = Math.max(0, multi - 1); if (!down) return; const d = down; down = null; if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 9 || performance.now() - d.t > 600) return; if (rulerOn) rulerTap(e.clientX, e.clientY, d.touch); else partTap(e.clientX, e.clientY); };
  c.addEventListener("pointerup", up); c.addEventListener("pointercancel", () => { multi = Math.max(0, multi - 1); down = null; });
  c.addEventListener("pointermove", e => { if (!rulerOn || e.pointerType !== "mouse" || e.buttons) return; const r = pick(e.clientX, e.clientY, false); snapDot.visible = !!(r && (r.kind === "corner" || r.kind === "edge")); if (r) snapDot.position.copy(r.p); if (pend && r) setRubber(pend, r.p); need(); });
  c.addEventListener("pointerleave", () => { snapDot.visible = false; need(); });
}

/* ---------------- views ---------------- */
const CENTER = V(0, 1200, 0), RADIUS = 1480;
const DIRS = { iso: V(1, 0.42, 1.3), front: V(0, 0.0001, 1), side: V(1, 0.0001, 0), top: V(0, 1, 0.0001) };
let view = "iso", anim = null, fitted = false;
function saveCam() { ST.cam = { p: cam.position.toArray().map(Math.round), t: controls.target.toArray().map(Math.round), z: cam.zoom, oh: ortho.userData.h || 0, view, fitted, wh: SZ().join("x") }; saveSoon(); }
function loadCam() { const c = ST.cam; if (!c || !c.p) return false; view = c.view || "iso"; fitted = !!c.fitted; if (c.oh) ortho.userData.h = c.oh; cam.position.fromArray(c.p); controls.target.fromArray(c.t); if (cam.isOrthographicCamera) { cam.zoom = c.z || 1; } resize(); cam.updateProjectionMatrix(); controls.update(); if (fitted && c.wh !== SZ().join("x")) goView(view, true); return true; }
/* the distance at which the tower with its dimensions just fits between the top bar and the toolbar */
const FITPTS = []; for (const x of [-560, 560]) for (const y of [0, 2470]) for (const z of [-560, 560]) FITPTS.push(V(x, y, z));
const FITTOP = []; for (const x of [-360, 360]) for (const z of [-360, 360]) FITTOP.push(V(x, 2100, z));
function fitDist(dir, tgt, pts = FITPTS) {
  const c = persp.clone(), [W, Hh] = SZ(), top = 80, bot = 100, side = 30; c.aspect = W / Hh; c.updateProjectionMatrix();
  const ok = d => { c.position.copy(tgt).addScaledVector(dir, d); c.lookAt(tgt); c.updateMatrixWorld(); for (const p of pts) { const v = p.clone().project(c), x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * Hh; if (x < side || x > W - side || y < top || y > Hh - bot) return false; } return true; };
  let lo = 500, hi = 40000; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (ok(m)) hi = m; else lo = m; } return hi; }
function goView(k, instant) {
  view = k; const dir = DIRS[k].clone().normalize(), tgt = k === "top" ? V(0, 0, 0) : CENTER.clone(); const to = tgt.clone().addScaledVector(dir, k === "top" ? Math.max(2900, 2100 + fitDist(dir, V(0, 2100, 0), FITTOP)) : fitDist(dir, tgt));
  const from = cam.position.clone(), ft = controls.target.clone(), z0 = cam.zoom, z1 = cam.isOrthographicCamera ? 1 : 1, t0 = performance.now(), T = instant ? 0 : 650;
  anim = () => { const u = T ? Math.min(1, (performance.now() - t0) / T) : 1, e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    cam.position.lerpVectors(from, to, e); controls.target.lerpVectors(ft, tgt, e); if (cam.isOrthographicCamera) { if (u >= 1 || !T) { ortho.userData.h = 2 * to.distanceTo(tgt) * Math.tan(THREE.MathUtils.degToRad(persp.fov) / 2); resize(); } cam.zoom = z0 + (z1 - z0) * e; cam.updateProjectionMatrix(); } if (u >= 1) { anim = null; fitted = true; saveCam(); } };
  syncToolbar(); need();
}
function setFlat(on) {
  ST.flat = on; save(); const from = cam, to = on ? ortho : persp;
  to.position.copy(from.position); to.quaternion.copy(from.quaternion);
  if (on) { const d = from.position.distanceTo(controls.target); ortho.userData.h = 2 * d * Math.tan(THREE.MathUtils.degToRad(persp.fov) / 2); ortho.zoom = 1; }
  else if (from.isOrthographicCamera) { const h = ortho.userData.h / from.zoom, d = h / 2 / Math.tan(THREE.MathUtils.degToRad(persp.fov) / 2), dir = from.position.clone().sub(controls.target).normalize(); persp.position.copy(controls.target).addScaledVector(dir, d); }
  cam = to; controls.object = cam; resize(); controls.update(); syncToolbar(); saveCam(); need();
}

/* ---------------- drawing ---------------- */
let dirty = true; const need = () => { dirty = true; };
let camKey = "";
controls.addEventListener("change", () => { const k = cam.position.toArray().concat(controls.target.toArray(), [cam.zoom]).map(v => v.toFixed(1)).join(); if (k === camKey) return; camKey = k; need(); if (!anim) saveCam(); });
controls.addEventListener("start", () => { fitted = false; });
let lastWH = "";
function resize() {
  const [w, h] = SZ(); renderer.setSize(w, h, false); labels.setSize(w, h); persp.aspect = w / h; persp.updateProjectionMatrix();
  const oh = ortho.userData.h || 3000; ortho.left = -oh * w / h / 2; ortho.right = oh * w / h / 2; ortho.top = oh / 2; ortho.bottom = -oh / 2; ortho.updateProjectionMatrix();
  for (const m of MATS) m.resolution.set(w, h); need();
  const wh = w + "x" + h; if (lastWH && wh !== lastWH && fitted && !anim) goView(view, true); lastWH = wh;
}
/* iPad/iPhone turning: the new size can arrive late, so look again a few times */
const settle = () => { resize(); for (const t of [60, 200, 450, 900]) setTimeout(resize, t); };
addEventListener("orientationchange", settle); if (window.visualViewport) visualViewport.addEventListener("resize", settle);
if (window.ResizeObserver) new ResizeObserver(() => resize()).observe(app);
/* labels that would cover each other are slid up or down, the more important first (base, heights, then the rest) */
function declutter() {
  const L = []; for (const d of DIMS) if (d.lab.visible) L.push(d); for (const m of meas) L.push(m);
  for (const d of L) { d.el.style.translate = ""; d.el.classList.remove("crowd"); }
  const R = L.map(d => ({ d, r: d.el.getBoundingClientRect() })).filter(q => q.r.width > 0).sort((a, b) => (a.d.pri - b.d.pri) || (a.r.top - b.r.top));
  const placed = [], hit = (r, dx, dy) => placed.some(p => r.left + dx < p.right + 4 && r.right + dx > p.left - 4 && r.top + dy < p.bottom + 4 && r.bottom + dy > p.top - 4);
  const OFF = [[0, 0], [0, -1], [0, 1], [-0.6, 0], [0.6, 0], [0, -2], [0, 2], [-0.6, -1], [0.6, -1], [-0.6, 1], [0.6, 1], [0, -3], [0, 3], [-1.1, 0], [1.1, 0]];
  for (const q of R) { const r = q.r, w = r.width + 6, h = r.height + 5; let best = null;
    for (const [a, b] of OFF) if (!hit(r, a * w, b * h)) { best = [a * w, b * h]; break; }
    if (!best) { if (q.d.pri >= 0) { q.d.el.classList.add("crowd"); continue; } best = [0, 0]; }
    if (best[0] || best[1]) q.d.el.style.translate = `${best[0]}px ${best[1]}px`;
    placed.push({ left: r.left + best[0], right: r.right + best[0], top: r.top + best[1], bottom: r.bottom + best[1] }); } }
addEventListener("resize", settle);
function loop() { requestAnimationFrame(loop); if (anim) { anim(); dirty = true; } controls.update(); if (!dirty) return; dirty = false; renderer.render(scene, cam); labels.render(scene, cam); declutter(); }

/* ---------------- interface ---------------- */
let toastT = 0; function toast(s) { const t = $("toast"); t.textContent = s; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 2600); }
function syncToolbar() {
  const q = s => document.querySelector(s);
  q("#bDims").classList.toggle("on", ST.dims && ST.mode === "all"); q("#bDimsT").textContent = !ST.dims ? "Sizes off" : ST.mode === "all" ? "All sizes" : "Tap part"; q("#bRuler").classList.toggle("on", rulerOn); q("#bFlat").classList.toggle("on", ST.flat);
  for (const k of ["iso", "front", "side", "top"]) q("#v-" + k).classList.toggle("on", view === k);
}
const open = (id, on) => { const el = $(id); const o = on === undefined ? !el.classList.contains("open") : on; for (const p of ["menu", "info"]) if (p !== id) $(p).classList.remove("open"); el.classList.toggle("open", o); ST.panel = document.querySelector(".panel.open") ? document.querySelector(".panel.open").id : null; save(); $("scrim").classList.toggle("on", document.querySelector(".panel.open") !== null); };
const UNITS = [["mm", "mm"], ["cm", "cm"], ["in", "inches"], ["ft", "ft + in"]];
function renderMenu() {
  const m = $("menuBody"); if (!m) return; const openSet = new Set(ST.openG || []);
  let h = `<div class="sec"><div class="lbl">Units</div><div class="seg">${UNITS.map(([k, n]) => `<button data-u="${k}" class="${ST.units === k ? "on" : ""}">${n}</button>`).join("")}</div></div>`;
  h += `<div class="sec"><label class="row sw big"><input type="checkbox" id="mDims" ${ST.dims ? "checked" : ""}><i></i><span>Show dimensions</span></label><div class="seg" style="margin-top:8px"><button data-mode="part" class="${ST.mode === "part" ? "on" : ""}">Tap a part</button><button data-mode="all" class="${ST.mode === "all" ? "on" : ""}">All sets below</button></div><p class="tip" style="margin-top:8px">${ST.mode === "part" ? "Tap the base, any tube or the antennas to see only that part's sizes." : "Shows every set that is switched on below."}</p></div><div class="lbl">Dimension sets</div>`;
  for (const g of GROUPS) { if (g.internal) continue; const ds = DIMS.filter(d => d.g === g.id), shown = ds.filter(shows).length;
    h += `<details data-g="${g.id}" ${openSet.has(g.id) ? "open" : ""}><summary><label class="sw" onclick="event.stopPropagation()"><input type="checkbox" data-grp="${g.id}" ${ST.groups[g.id] ? "checked" : ""}><i style="--c:${g.color}"></i></label><span class="gn"><span class="chip" style="background:${g.color}"></span>${g.name}<small>${g.about}</small></span><span class="cnt">${shown}/${ds.length}</span></summary><div class="dlist">`;
    for (const d of ds) h += `<label class="row"><input type="checkbox" data-dim="${d.id}" ${shows(d) ? "checked" : ""}><span class="ck" style="--c:${g.color}"></span><span class="dn">${d.name}</span><b>${fmt(d.mm)}</b></label>`;
    h += `</div></details>`; }
  h += `<div class="sec"><label class="row sw"><input type="checkbox" id="mNames" ${ST.names ? "checked" : ""}><i></i><span>Names on the dimension labels</span></label><label class="row sw"><input type="checkbox" id="mFaded" ${ST.faded ? "checked" : ""}><i></i><span>Keep faded labels of hidden dimensions <small>(tap one to bring it back)</small></span></label></div>`;
  h += `<div class="sec btns"><button class="pill" id="mAll">Show every dimension</button><button class="pill" id="mReset">Back to the start</button></div><p class="tip">Tip: tap any dimension label on the tower to hide it; tap its faded label to bring it back.</p>`;
  const sc = m.scrollTop; m.innerHTML = h; m.scrollTop = sc;
  m.querySelectorAll("details").forEach(dt => dt.addEventListener("toggle", () => { ST.openG = [...m.querySelectorAll("details[open]")].map(e => e.dataset.g); save(); }));
  m.querySelectorAll("[data-mode]").forEach(b => b.onclick = () => { ST.mode = b.dataset.mode; ST.dims = true; save(); applyDims(); });
  m.querySelectorAll("[data-u]").forEach(b => b.onclick = () => { ST.units = b.dataset.u; save(); applyDims(); });
  $("mDims").onchange = e => { ST.dims = e.target.checked; save(); applyDims(); };
  m.querySelectorAll("[data-grp]").forEach(c => c.onchange = () => { ST.groups[c.dataset.grp] = c.checked; if (c.checked) { ST.dims = true; ST.mode = "all"; } save(); applyDims(); });
  m.querySelectorAll("[data-dim]").forEach(c => c.onchange = () => { const d = DIMS.find(x => x.id === c.dataset.dim); setShown(d, c.checked); if (c.checked) ST.mode = "all"; save(); applyDims(); });
  $("mNames").onchange = e => { ST.names = e.target.checked; save(); applyDims(); };
  $("mFaded").onchange = e => { ST.faded = e.target.checked; save(); applyDims(); };
  $("mAll").onclick = () => { ST.hidden = []; ST.off = []; ST.dims = true; ST.mode = "all"; for (const g of GROUPS) ST.groups[g.id] = true; save(); applyDims(); };
  $("mReset").onclick = () => { ST.hidden = []; ST.off = DIMS.filter(d => !d.def).map(d => d.id); ST.dims = true; ST.mode = "part"; ST.sel = null; ST.names = false; ST.faded = true; for (const g of GROUPS) ST.groups[g.id] = g.on; save(); applyDims(); goView("iso"); };
}
function renderInfo() {
  const m = $("infoBody"); if (!m) return; const isc = m.scrollTop;
  let h = `<p class="lead">The Sears Tower from the Robot Race track model: nine square tubes in a 3 × 3 bundle on a black base plate. Each tube is <b>${fmt(K)}</b> square. The tubes stop at four heights: ${STEPS.map(s => `${s.n} at ${s.fl} floors`).join(", ")}. All sizes are the model's real build sizes.</p>`;
  h += `<div class="seg small">${UNITS.map(([k, n]) => `<button data-u="${k}" class="${ST.units === k ? "on" : ""}">${n}</button>`).join("")}</div>`;
  for (const g of GROUPS) { if (g.internal) continue; h += `<h3><span class="chip" style="background:${g.color}"></span>${g.name}</h3><p class="gabout">${g.about}</p><table>`;
    for (const d of DIMS.filter(d => d.g === g.id)) h += `<tr data-dim="${d.id}" class="${!d.obj.visible ? "off" : ""}"><td>${d.name}</td><td class="v">${fmt(d.mm)}</td><td class="eye" title="Show or hide">${!d.obj.visible ? "○" : "●"}</td></tr>`;
    h += `</table>`; }
  const sbH = 0.3 * K, sbW = 0.5 * K, sbD = 1.5 * K;
  h += `<h3>Other sizes</h3><table class="plain"><tr><td>Height of the whole tower (roof)</td><td class="v">${fmt(H(110) * K)}</td></tr><tr><td>Roof cap plate on every tube (not in the heights above)</td><td class="v">${fmt(0.9 * K)} sq × ${fmt(0.05 * K)}</td></tr><tr><td>Small blocks on the left and right of the base (not part of the base)</td><td class="v">${fmt(sbW)} × ${fmt(sbD)}, ${fmt(sbH)} tall</td></tr><tr><td>Roof equipment boxes on the lower steps</td><td class="v">${fmt(0.34 * K)} × ${fmt(0.3 * K)} × ${fmt(0.12 * K)}</td></tr><tr><td>Antenna base</td><td class="v">${fmt(0.14 * K)} across, ${fmt(0.5 * K)} tall</td></tr></table>`;
  h += `<p class="tip">Tap a row to show or hide that dimension and see it on the tower.</p>`;
  m.innerHTML = h; m.scrollTop = isc;
  m.querySelectorAll("[data-u]").forEach(b => b.onclick = () => { ST.units = b.dataset.u; save(); applyDims(); });
  m.querySelectorAll("tr[data-dim]").forEach(r => r.onclick = () => { const d = DIMS.find(x => x.id === r.dataset.dim), off = r.classList.contains("off");
    if (off || ST.mode === "part") { setShown(d, true); ST.mode = "all"; save(); applyDims(); flash(d); if (innerWidth < 700) open("info", false); } else { setShown(d, false); save(); applyDims(); } });
}
function flash(d) { d.el.classList.remove("flash"); void d.el.offsetWidth; d.el.classList.add("flash"); d.mat.linewidth = 5; need(); setTimeout(() => { d.mat.linewidth = 2.2; need(); }, 1600); }

$("bMenu").onclick = () => open("menu"); $("bInfo").onclick = () => open("info");
$("scrim").onclick = () => { open("menu", false); open("info", false); };
document.querySelectorAll(".panel .x").forEach(b => b.onclick = () => open(b.closest(".panel").id, false));
$("bDims").onclick = () => { if (!ST.dims) ST.dims = true; else ST.mode = ST.mode === "all" ? "part" : "all"; save(); applyDims(); toast(ST.mode === "all" ? "All the dimension sets that are switched on in the menu" : "Tap a part of the tower to see its sizes"); };
$("bRuler").onclick = () => setRuler(!rulerOn);
$("bFlat").onclick = () => { setFlat(!ST.flat); toast(ST.flat ? "Flat view: no perspective, sizes read true" : "Perspective view"); };
for (const k of ["iso", "front", "side", "top"]) $("v-" + k).onclick = () => goView(k);
$("bFit").onclick = () => goView(view);
for (const ev of ["gesturestart", "gesturechange", "selectstart", "contextmenu", "dragstart", "dblclick"]) document.addEventListener(ev, e => e.preventDefault());

/* ---------------- updates: reload by itself when a newer version is on the site ---------------- */
{ const BUILD = __BUILD__; let busy = false;
  const check = async () => { if (busy) return; busy = true;
    try { const r = await fetch("version.json?t=" + Date.now(), { cache: "no-store" }); if (r.ok) { const v = (await r.json()).build;
      if (v && v !== BUILD) { const k = "st_upd_" + v, n = +(sessionStorage.getItem(k) || 0); if (n < 3) { sessionStorage.setItem(k, n + 1); save(); toast("Updating to the newest version…"); setTimeout(() => location.replace(location.pathname + "?v=" + v + location.hash), 500); } } } } catch (e) { }
    busy = false; };
  setTimeout(check, 1200); setInterval(check, 120000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) check(); }); addEventListener("focus", check); addEventListener("pageshow", e => { if (e.persisted) check(); }); }
document.addEventListener("keydown", e => { if (e.key === "Escape") { if (pend) { clearPending(); renderRuler(); } else if (rulerOn) setRuler(false); open("menu", false); open("info", false); } if (e.key === "r" && !e.metaKey && !e.ctrlKey) setRuler(!rulerOn); });

resize(); if (ST.flat) { cam = ortho; controls.object = ortho; } if (!loadCam()) goView("iso", true); else if (cam.isOrthographicCamera) resize();
for (const [a, b] of ST.meas || []) addMeasure(V(...a), V(...b), true); selected = meas[meas.length - 1] || null; markSel();
applyDims(); if (ST.ruler) setRuler(true, true); if (ST.panel && $(ST.panel)) open(ST.panel, true); loop();
document.body.classList.add("ready");
window.__proj = (x, y, z) => toScreen(V(x, y, z)); window.__cam = () => [cam.position.toArray().map(Math.round), controls.target.toArray().map(Math.round)];

