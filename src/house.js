// The 1,490 sq ft modular farmhouse, modelled from its plan and elevations.
// 1 unit = 1 foot. x runs along the front, z runs back to front, y is up.
// Levels from the drawing: plinth 1'-6", lower roof 10'-0", upper ridge 12'-9", top ridge 16'-6".
import * as THREE from 'three';

const C = {
  wall: 0xf1efea, partition: 0xd3d2cc, plinth: 0x4a4644, block: 0x8f8a86, tile: 0xd9d5cd,
  steel: 0xf0643c, sheet: 0x4d5560, seam: 0x69727e, soffit: 0xf4f2ee, frame: 0x2b2a2b,
  glass: 0x5d7480, deck: 0xb98357, cloth: 0xc9c3b8, timber: 0x9a6a45, line: 0x2a1511,
};
const PLINTH = 1.5;
const LAYERS = ['ground', 'frame', 'walls', 'openings', 'roof'];

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (v) => { const t = clamp(v); return t * t * (3 - 2 * t); };
const span = (v, a, b) => smooth((v - a) / (b - a));

/* roof planes as height functions of (x, z) */
const H = {
  main: (x, z) => 16.5 - 0.43 * Math.abs(z - 28.05),
  foyer: (x) => 16.5 - 0.43 * Math.abs(x - 25.3),
  low: (x, z) => 12.75 - 0.25 * Math.abs(z - 9.5),
  hip: (x) => 12.75 - 0.25 * (x - 44.5),
  shed: (x) => 12.75 - 0.1647 * (x - 29.3),
};

export function createHouse(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(20, 1, 10, 900);

  scene.add(new THREE.HemisphereLight(0xfff6ee, 0x9c6a58, 1.75));
  const sun = new THREE.DirectionalLight(0xfff1e0, 2.5);
  sun.position.set(-38, 74, 84);
  sun.target.position.set(27, 0, 22);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -52, right: 52, top: 52, bottom: -52, near: 10, far: 220 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.12;
  scene.add(sun, sun.target);

  const earth = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.ShadowMaterial({ color: 0x2a0b05, opacity: 0.38 }));
  earth.rotation.x = -Math.PI / 2;
  earth.receiveShadow = true;
  scene.add(earth);

  /* ---------- pieces: each part of a layer falls into place on its own ---------- */
  const pieces = Object.fromEntries(LAYERS.map((l) => [l, []]));
  const piece = (layer) => {
    const g = new THREE.Group();
    scene.add(g);
    const p = { g, mats: [], y: 0 };
    pieces[layer].push(p);
    return p;
  };
  const mat = (p, color, o = {}) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...o });
    p.mats.push({ m, base: m.opacity, see: m.transparent });
    return m;
  };
  const add = (p, geo, m, { edges = true, cast = true } = {}) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    if (edges) {
      const lm = new THREE.LineBasicMaterial({ color: C.line, transparent: true, opacity: 0.42 });
      p.mats.push({ m: lm, base: 0.42, see: true });
      mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 25), lm));
    }
    p.g.add(mesh);
    return mesh;
  };
  const box = (p, m, x0, x1, y0, y1, z0, z1, o) => {
    const mesh = add(p, new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m, o);
    mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    return mesh;
  };
  const bar = (p, m, a, b, t = 0.5) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const mesh = add(p, new THREE.BoxGeometry(t * 0.8, t, A.distanceTo(B)), m, { edges: false });
    mesh.position.copy(A).add(B).multiplyScalar(0.5);
    mesh.lookAt(B);
    return mesh;
  };

  /* ---------- ground ---------- */
  const COLS = [
    [0, 19.9], [0, 36.2], [15, 0], [15, 6.4], [15, 19.9], [15, 26.3], [15, 36.2], [21.3, 19.9], [21.3, 26.3], [21.3, 36.2],
    [21.3, 42.9], [29.3, 0], [29.3, 6.4], [29.3, 19.9], [29.3, 26.3], [29.3, 36.2], [29.3, 42.9], [41, 0], [41, 6.4], [41, 18.8],
    [53.3, 0], [53.3, 6.4], [53.3, 18.8], [43.6, 36.2],
  ];
  const ROOMS = [[0, 43.6, 19.9, 36.2], [15, 41, 0, 19.9], [41, 53.3, 0, 18.8], [21.3, 29.3, 36.2, 42.9]];
  {
    const blocks = piece('ground');
    const bm = mat(blocks, C.block);
    COLS.forEach(([x, z]) => box(blocks, bm, x - 1, x + 1, 0, 1.2, z - 1, z + 1));
    const slab = piece('ground');
    const sm = mat(slab, C.plinth), tm = mat(slab, C.tile);
    ROOMS.forEach(([x0, x1, z0, z1]) => {
      box(slab, sm, x0 - 0.25, x1 + 0.25, 0, PLINTH - 0.12, z0 - 0.25, z1 + 0.25, { edges: false });
      box(slab, tm, x0, x1, PLINTH - 0.12, PLINTH, z0, z1, { edges: false });
    });
    // cement tile joints, 2 ft grid
    const pts = [];
    ROOMS.forEach(([x0, x1, z0, z1]) => {
      for (let x = Math.ceil(x0 / 2) * 2; x < x1; x += 2) pts.push(x, PLINTH + 0.02, z0, x, PLINTH + 0.02, z1);
      for (let z = Math.ceil(z0 / 2) * 2; z < z1; z += 2) pts.push(x0, PLINTH + 0.02, z, x1, PLINTH + 0.02, z);
    });
    const lm = new THREE.LineBasicMaterial({ color: C.line, transparent: true, opacity: 0.2 });
    slab.mats.push({ m: lm, base: 0.2, see: true });
    slab.g.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)), lm));

    const decks = piece('ground');
    const dm = mat(decks, C.deck), pm = mat(decks, C.tile);
    [[0.2, 14.6, 10.2, 19.5], [44, 51.4, 19.3, 36.2], [29.2, 41.6, -6.4, -0.4]].forEach(([x0, x1, z0, z1]) => {
      const n = Math.floor((x1 - x0) / 0.62);
      const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.52, 0.3, z1 - z0), dm, n);
      const M = new THREE.Matrix4();
      for (let i = 0; i < n; i++) im.setMatrixAt(i, M.makeTranslation(x0 + 0.3 + i * 0.62, 1.05, (z0 + z1) / 2));
      im.castShadow = im.receiveShadow = true;
      decks.g.add(im);
      box(decks, mat(decks, C.plinth), x0 + 0.5, x1 - 0.5, 0, 0.9, z0 + 0.5, z1 - 0.5, { edges: false });
    });
    box(decks, pm, 21.1, 29.5, 0, 1.3, 43.15, 47.3);
    box(decks, pm, 20.4, 30.2, 0, 0.65, 43.15, 48.3);

    const life = piece('ground');
    const cloth = mat(life, C.cloth), wood = mat(life, C.timber), dark = mat(life, C.frame);
    const f = (m, x0, x1, h0, h1, z0, z1) => box(life, m, x0, x1, PLINTH + h0, PLINTH + h1, z0, z1);
    f(cloth, 17.6, 24, 0.4, 2, 7, 14.6); f(wood, 17.4, 24.2, 0, 3.4, 6.7, 7);            // bed 2
    f(cloth, 45.6, 52.6, 0.4, 2, 9, 15.8); f(wood, 52.6, 52.9, 0, 3.4, 8.8, 16);         // bed 1
    f(wood, 36.8, 40.4, 2.2, 2.5, 24.8, 33); f(dark, 38.3, 38.9, 0, 2.2, 28.4, 29.4);    // dining table
    [26, 28.9, 31.8].forEach((z) => { f(cloth, 35, 36.2, 0, 1.6, z - 0.7, z + 0.7); f(cloth, 41, 42.2, 0, 1.6, z - 0.7, z + 0.7); });
    f(cloth, 0.8, 3.4, 0, 1.7, 23.6, 35.4); f(cloth, 3.4, 11.4, 0, 1.7, 32.9, 35.4);     // sofa
    f(wood, 5.4, 10, 0, 1.1, 24.6, 31);                                                  // low table
    f(wood, 29.8, 31.8, 0, 2.9, 1, 11); f(dark, 29.8, 31.8, 2.9, 3.05, 1, 11);            // kitchen counter
    for (let i = 0; i < 8; i++) f(wood, 28.4 - i * 0.85, 29.2 - i * 0.85, 0, 0.75 * (i + 1), 26.8, 29.9); // stair
  }

  /* ---------- frame: columns, then mild-steel beams ---------- */
  const topAt = (x, z) => {
    if (z > 37) return H.foyer(x) - 0.4;
    if (z >= 19.8 && x <= 29.4) return H.main(x, z) - 0.4;
    if (z > 19.8) return H.shed(x) - 0.4;
    return Math.min(H.low(x, z), x > 44.5 ? H.hip(x) : 99) - 0.4;
  };
  [...COLS].sort((a, b) => a[0] - b[0]).forEach(([x, z]) => {
    const p = piece('frame');
    box(p, mat(p, C.steel, { roughness: 0.6 }), x - 0.3, x + 0.3, PLINTH, topAt(x, z), z - 0.3, z + 0.3, { edges: false });
  });
  const v = (x, z, y = topAt(x, z)) => [x, y, z];
  const ridge = (x, z, y) => [x, y - 0.4, z];
  [
    [v(0, 36.2), v(15, 36.2)], [v(15, 36.2), v(29.3, 36.2)], [v(0, 19.9), v(15, 19.9)], [v(15, 19.9), v(29.3, 19.9)],
    [v(0, 19.9), ridge(0, 28.05, 16.5)], [ridge(0, 28.05, 16.5), v(0, 36.2)], [v(15, 19.9), ridge(15, 28.05, 16.5)], [ridge(15, 28.05, 16.5), v(15, 36.2)],
    [v(29.3, 19.9), ridge(29.3, 28.05, 16.5)], [ridge(29.3, 28.05, 16.5), v(29.3, 36.2)], [ridge(0, 28.05, 16.5), ridge(29.3, 28.05, 16.5)],
    [v(21.3, 42.9), ridge(25.3, 42.9, 16.5)], [ridge(25.3, 42.9, 16.5), v(29.3, 42.9)], [ridge(25.3, 28.05, 16.5), ridge(25.3, 42.9, 16.5)],
    [v(21.3, 36.2, 14.4), v(21.3, 42.9)], [v(29.3, 36.2, 14.4), v(29.3, 42.9)],
    [v(29.3, 36.2, 12.3), v(43.6, 36.2)], [v(43.6, 36.2), v(43.6, 18.8, 10)], [v(29.3, 19.9, 12.3), v(43.6, 18.8, 10)],
    [v(15, 0), v(29.3, 0)], [v(29.3, 0), v(41, 0)], [v(41, 0), v(53.3, 0)], [v(53.3, 0), v(53.3, 18.8)], [v(41, 18.8), v(53.3, 18.8)],
    [v(15, 0), ridge(15, 9.5, 12.75)], [ridge(15, 9.5, 12.75), v(15, 19.9, 9.9)], [v(29.3, 0), ridge(29.3, 9.5, 12.75)], [v(41, 0), ridge(41, 9.5, 12.75)],
    [ridge(41, 9.5, 12.75), v(41, 18.8)], [ridge(15, 9.5, 12.75), ridge(44.5, 9.5, 12.75)], [ridge(44.5, 9.5, 12.75), v(53.3, 0)], [ridge(44.5, 9.5, 12.75), v(53.3, 18.8)],
  ].forEach(([a, b]) => { const p = piece('frame'); bar(p, mat(p, C.steel, { roughness: 0.6 }), a, b); });

  /* ---------- walls and the openings cut in them ---------- */
  function wall({ a, b, top, base = PLINTH, holes = [], t = 0.5, color = C.wall, trim = true }) {
    const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
    const line = typeof top === 'number' ? [[0, top], [len, top]] : top;
    const s = new THREE.Shape();
    s.moveTo(0, base); s.lineTo(len, base);
    [...line].reverse().forEach(([u, y]) => s.lineTo(u, y));
    s.closePath();
    holes.forEach(([u0, u1, y0, y1]) => {
      const h = new THREE.Path();
      h.moveTo(u0, y0); h.lineTo(u0, y1); h.lineTo(u1, y1); h.lineTo(u1, y0); h.closePath();
      s.holes.push(h);
    });
    const geo = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false });
    geo.translate(0, 0, -t / 2);
    const p = piece('walls');
    const m = add(p, geo, mat(p, color));
    const place = (o) => { o.position.set(a[0], 0, a[1]); o.rotation.y = Math.atan2(-dz, dx); };
    place(m);
    // vertical joints between the precast panels, every 4 ft
    if (trim) {
      const pts = [];
      const yTop = (u) => { for (let i = 1; i < line.length; i++) if (u <= line[i][0]) { const [u0, y0] = line[i - 1], [u1, y1] = line[i]; return y0 + ((y1 - y0) * (u - u0)) / (u1 - u0); } return line.at(-1)[1]; };
      for (let u = 4; u < len - 1; u += 4) {
        if (holes.some(([u0, u1]) => u > u0 - 0.1 && u < u1 + 0.1)) continue;
        [t / 2 + 0.02, -t / 2 - 0.02].forEach((z) => pts.push(u, base, z, u, yTop(u), z));
      }
      const lm = new THREE.LineBasicMaterial({ color: C.line, transparent: true, opacity: 0.22 });
      p.mats.push({ m: lm, base: 0.22, see: true });
      const l = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)), lm);
      place(l); p.g.add(l);
    }
    holes.forEach(([u0, u1, y0, y1, n = 3, rail]) => {
      const q = piece('openings');
      const g = new THREE.Group(); place(g); q.g.add(g);
      const fm = mat(q, C.frame, { roughness: 0.5 });
      const gm = mat(q, C.glass, { transparent: true, opacity: 0.5, roughness: 0.15 });
      const put = (x0, x1, yy0, yy1, d, mm, cast = true) => {
        const k = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, yy1 - yy0, d), mm);
        k.position.set((x0 + x1) / 2, (yy0 + yy1) / 2, 0); k.castShadow = cast; g.add(k);
      };
      const w = 0.22;
      put(u0, u1, y0, y1, 0.08, gm, false);
      put(u0, u1, y0, y0 + w, 0.6, fm); put(u0, u1, y1 - w, y1, 0.6, fm);
      for (let i = 0; i <= n; i++) { const c = u0 + w / 2 + ((u1 - u0 - w) * i) / n; put(c - w / 2, c + w / 2, y0, y1, i % n ? 0.34 : 0.6, fm); }
      if (rail) put(u0, u1, rail - w / 2, rail + w / 2, 0.34, fm);
    });
  }
  // precast concrete, outside
  wall({ a: [0, 36.2], b: [21.3, 36.2], top: 12.9, holes: [[1.9, 14, 2.7, 11.2, 4]] });
  wall({ a: [0, 19.9], b: [0, 36.2], top: [[0, 12.9], [8.15, 16.4], [16.3, 12.9]], holes: [[3.6, 12.6, 2.7, 11.2, 3]] });
  wall({ a: [0, 19.9], b: [15, 19.9], top: 12.9, holes: [[3.4, 11.4, 1.6, 8.6, 4]] });
  wall({ a: [15, 19.9], b: [29.3, 19.9], top: 12.9, base: 10.4, trim: false });
  wall({ a: [29.3, 36.2], b: [29.3, 19.9], top: [[0, 12.9], [8.15, 16.4], [16.3, 12.9]], base: 10.6, trim: false });
  wall({ a: [21.3, 36.2], b: [21.3, 42.9], top: 14.7, holes: [[1.4, 4.6, 2.7, 9.6, 1]] });
  wall({ a: [29.3, 42.9], b: [29.3, 36.2], top: 14.7, holes: [[2.1, 5.3, 2.7, 9.6, 1]] });
  wall({ a: [21.3, 42.9], b: [29.3, 42.9], top: [[0, 14.7], [4, 16.4], [8, 14.7]], holes: [[1.2, 6.8, 1.55, 10.6, 2, 8]], trim: false });
  wall({ a: [29.3, 36.2], b: [43.6, 36.2], top: [[0, 12.7], [14.3, 10.35]], holes: [[2.5, 12, 2.7, 9, 3]] });
  wall({ a: [43.6, 36.2], b: [43.6, 18.8], top: 10.3, holes: [[1.6, 14, 1.6, 8.6, 4]] });
  wall({ a: [41, 18.8], b: [53.3, 18.8], top: 10.3, holes: [[4.3, 10.4, 1.6, 8.6, 3]] });
  wall({ a: [53.3, 18.8], b: [53.3, 0], top: 10.4 });
  wall({ a: [53.3, 0], b: [15, 0], top: 10.3, holes: [[3.7, 6.3, 6.4, 8.6, 1], [15.1, 18.1, 1.55, 8.6, 1], [18.8, 21.6, 5, 8.6, 1], [32.4, 35.3, 6.4, 8.6, 1]] });
  wall({ a: [15, 0], b: [15, 19.9], top: [[0, 10.3], [9.5, 12.6], [19.9, 10.1]], holes: [[10.9, 17, 1.6, 8.6, 3]] });
  // Repicon partitions, inside
  [
    [[15.2, 19.9], [29.3, 19.9]], [[29.3, 0.2], [29.3, 14]], [[15.2, 6.4], [26, 6.4]], [[41, 0.2], [41, 14.2]], [[41, 6.4], [46.4, 6.4]], [[48.6, 6.4], [53, 6.4]],
    [[15, 20.1], [15, 29.6]], [[21.3, 20.1], [21.3, 29.6]], [[21.3, 26.3], [29.3, 26.3]],
  ].forEach(([a, b]) => wall({ a, b, top: 9.6, t: 0.34, color: C.partition, trim: false }));

  /* ---------- roof: puff panels with standing seams ---------- */
  function roof(poly, h, along) {
    const p = piece('roof');
    const tris = THREE.ShapeUtils.triangulateShape(poly.map(([x, z]) => new THREE.Vector2(x, z)), []);
    const sheet = (hi, lo) => {
      const pos = [];
      const P = (i, d) => { const [x, z] = poly[i]; return [x, h(x, z) + d, z]; };
      const area = poly.reduce((s, [x, z], i) => { const [x2, z2] = poly[(i + 1) % poly.length]; return s + x * z2 - x2 * z; }, 0);
      tris.forEach(([a, b, c]) => {
        const [A, B, D] = [poly[a], poly[b], poly[c]];
        const ccw = (B[0] - A[0]) * (D[1] - A[1]) - (B[1] - A[1]) * (D[0] - A[0]) > 0;
        const o = ccw ? [a, c, b] : [a, b, c];
        o.forEach((i) => pos.push(...P(i, hi)));
        [...o].reverse().forEach((i) => pos.push(...P(i, lo)));
      });
      poly.forEach((_, i) => {
        const j = (i + 1) % poly.length;
        const [a, b] = area > 0 ? [i, j] : [j, i];
        pos.push(...P(a, hi), ...P(b, hi), ...P(b, lo), ...P(a, hi), ...P(b, lo), ...P(a, lo));
      });
      const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.computeVertexNormals();
      return g;
    };
    add(p, sheet(0.62, 0.5), mat(p, C.sheet, { roughness: 0.55, side: THREE.DoubleSide }), { edges: false });
    add(p, sheet(0.5, -0.02), mat(p, C.soffit, { side: THREE.DoubleSide }));
    // seams run down the slope: scan the polygon across it
    const k = along === 'z' ? 0 : 1, segs = [];
    const lo = Math.min(...poly.map((q) => q[k])), hi = Math.max(...poly.map((q) => q[k]));
    for (let c = lo + 0.06; c < hi; c += 1.15) {
      const hits = [];
      poly.forEach((A, i) => { const B = poly[(i + 1) % poly.length]; if ((A[k] <= c) !== (B[k] <= c)) hits.push(A[1 - k] + ((B[1 - k] - A[1 - k]) * (c - A[k])) / (B[k] - A[k])); });
      hits.sort((a, b) => a - b);
      for (let i = 0; i + 1 < hits.length; i += 2) if (hits[i + 1] - hits[i] > 0.3) segs.push([c, hits[i], hits[i + 1]]);
    }
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, 0.2, 1), mat(p, C.seam, { roughness: 0.55 }), segs.length);
    const o = new THREE.Object3D();
    segs.forEach(([c, s, e], i) => {
      const A = along === 'z' ? [c, s] : [s, c], B = along === 'z' ? [c, e] : [e, c];
      const a = new THREE.Vector3(A[0], h(...A) + 0.68, A[1]), b = new THREE.Vector3(B[0], h(...B) + 0.68, B[1]);
      o.position.copy(a).add(b).multiplyScalar(0.5); o.scale.set(1, 1, a.distanceTo(b)); o.lookAt(b); o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
    });
    im.castShadow = true;
    p.g.add(im);
  }
  roof([[13, 9.5], [44.5, 9.5], [55.5, -1.5], [13, -1.5]], H.low, 'z');
  roof([[44.5, 9.5], [55.5, 20.5], [55.5, -1.5]], (x) => H.hip(x), 'x');
  roof([[13, 9.5], [29.3, 9.5], [29.3, 19.7], [13, 19.7]], H.low, 'z');
  roof([[29.3, 9.5], [44.5, 9.5], [55.5, 20.5], [46, 20.5]], H.low, 'z');
  roof([[29.6, 9.7], [46, 20.5], [46, 38], [29.6, 38]], (x) => H.shed(x), 'x');
  roof([[-2.3, 28.05], [30.5, 28.05], [30.5, 18], [-2.3, 18]], H.main, 'z');
  roof([[-2.3, 28.05], [25.3, 28.05], [18.6, 34.75], [18.6, 38.2], [-2.3, 38.2]], H.main, 'z');
  roof([[25.3, 28.05], [30.5, 28.05], [30.5, 33.25]], H.main, 'z');
  roof([[25.3, 28.05], [25.3, 45], [18.6, 45], [18.6, 34.75]], (x) => H.foyer(x), 'x');
  roof([[25.3, 28.05], [32, 34.75], [32, 45], [25.3, 45]], (x) => H.foyer(x), 'x');

  /* ---------- state ---------- */
  const RISE = { ground: 5, frame: 15, walls: 17, openings: 19, roof: 23 };
  const lift = { ground: 1, frame: 1, walls: 1, openings: 1, roof: 1 };
  const view = { az: 0.62, el: 0.3, turn: 0, sx: 0, sy: 0, zoom: 1 };
  let W = 1, Hh = 1, dirty = true;

  function applyLift(layer) {
    const L = lift[layer], list = pieces[layer], n = Math.max(1, list.length - 1), s = 0.7;
    list.forEach((p, i) => {
      const l = clamp(L * (1 + s) - s * (1 - i / n));
      const e = l * l;
      p.g.position.y = e * RISE[layer];
      const o = 1 - clamp((l - 0.15) / 0.75);
      p.g.visible = o > 0.004;
      p.mats.forEach(({ m, base, see }) => {
        const t = see || o < 0.999;
        if (m.transparent !== t) { m.transparent = t; m.needsUpdate = true; }
        m.opacity = base * o;
      });
    });
    dirty = true;
  }
  function place() {
    const tanV = Math.tan((camera.fov * Math.PI) / 360), aspect = W / Hh;
    // keep about 66 ft of width and 36 ft of height in the frame
    const d = Math.max(33 / (tanV * aspect * view.fw), 18 / (tanV * view.fh)) / view.zoom;
    const az = view.az + view.turn;
    camera.position.set(27 + d * Math.sin(az) * Math.cos(view.el), 6 + d * Math.sin(view.el), 21 + d * Math.cos(az) * Math.cos(view.el));
    camera.lookAt(27, 6, 21);
    camera.setViewOffset(W, Hh, -view.sx * W, -view.sy * Hh, W, Hh);
  }
  view.fw = 1; view.fh = 1;

  const api = {
    layers: LAYERS, lift, view,
    resize() {
      const r = canvas.parentElement.getBoundingClientRect();
      W = Math.max(1, r.width); Hh = Math.max(1, r.height);
      renderer.setPixelRatio(Math.min(devicePixelRatio, W < 700 ? 1.75 : 2));
      renderer.setSize(W, Hh, false);
      camera.aspect = W / Hh;
      dirty = true;
    },
    touch() { dirty = true; },
    setLift(layer, value) { if (lift[layer] !== value) { lift[layer] = value; applyLift(layer); } },
    // scroll position 0 to 1: whole house, taken apart, then built back layer by layer
    scrub(p) {
      const out = { ground: 0, frame: span(p, 0.09, 0.19), walls: span(p, 0.06, 0.17), openings: span(p, 0.05, 0.15), roof: span(p, 0.02, 0.13) };
      const back = { ground: 0, frame: span(p, 0.33, 0.43), walls: span(p, 0.49, 0.58), openings: span(p, 0.64, 0.72), roof: span(p, 0.78, 0.89) };
      LAYERS.forEach((l) => api.setLift(l, out[l] * (1 - back[l])));
    },
    render() {
      if (!dirty) return;
      dirty = false;
      place();
      renderer.render(scene, camera);
    },
  };
  LAYERS.forEach(applyLift);
  api.resize();
  return api;
}
