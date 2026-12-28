// Opening splash: the logo's sun hops off the roof, falls, bursts, floods the screen orange, and the orange opens onto the page.
// Every frame is worked out from the time alone, so a slow device drops frames but never the ending.
const FALL = 800, SQUASH = 110, FLOOD = 680, OPEN = 760;
export const COVERED = FALL + SQUASH + FLOOD;
export const TOTAL = COVERED + OPEN;

const ORANGE = '#c8662e', HOP = 28;
const part = (t, from, length) => Math.min(1, Math.max(0, (t - from) / length));
const flood = (p) => p ** 2.6; // slow at first, so the drops are seen, then a rush
const opening = (p) => p * p * (3 - 2 * p);

// fixed numbers, so the splash has the same good shape every time: sideways speed, upward speed, size
const DROPS = [[-0.62, 0.86, 13], [-0.44, 1.12, 20], [-0.31, 0.78, 9], [-0.2, 1.3, 15], [-0.09, 1.02, 24], [0.04, 1.42, 11], [0.13, 0.9, 18], [0.24, 1.2, 9], [0.33, 0.7, 14], [0.46, 1.06, 22], [0.64, 0.82, 10], [-0.8, 0.6, 8], [0.82, 0.56, 9], [-0.52, 0.5, 16], [0.54, 0.46, 15]];

// a round blob with a liquid edge; the edge calms down as "wobble" goes to 0
const blob = (ctx, x, y, r, wobble, turn) => {
  ctx.beginPath();
  for (let i = 0; i <= 160; i++) {
    const a = (i / 160) * Math.PI * 2;
    const edge = 0.5 * Math.sin(5 * a + 1.3 + turn) + 0.3 * Math.sin(9 * a + 0.4 - turn) + 0.2 * Math.sin(14 * a + 2.2);
    const d = r * (1 + wobble * edge);
    ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  ctx.fill();
};

export const draw = (ctx, w, h, sun, t) => {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = ORANGE;
  const { x, y, r } = sun, ground = h - r;

  if (t < FALL) {
    const s = t / FALL, drop = Math.max(0, ground - y);
    const root = Math.sqrt(2 * HOP) + Math.sqrt(2 * HOP + 2 * drop), g = root * root, v = Math.sqrt(2 * HOP) * root;
    const stretch = 1 + 0.22 * part(s, 0.55, 0.45);
    ctx.beginPath();
    ctx.ellipse(x, y - v * s + (g / 2) * s * s, r / Math.sqrt(stretch), r * stretch, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  const flat = part(t, FALL, SQUASH);
  if (flat < 1) {
    const ry = r * (1.22 - 0.72 * flat);
    ctx.beginPath();
    ctx.ellipse(x, h - ry, r * (0.9 + 1.1 * flat), ry, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (t < COVERED) {
    const start = FALL + SQUASH, p = part(t, start, FLOOD), age = (t - start) / 1000;
    const size = Math.min(1.25, Math.max(0.75, h / 800));
    for (const [side, up, big] of DROPS) {
      ctx.beginPath();
      ctx.arc(x + side * 900 * size * age, h - r - up * 1250 * size * age + 1500 * size * age * age, big * size * (1 - 0.35 * p), 0, Math.PI * 2);
      ctx.fill();
    }
    const far = Math.hypot(Math.max(x, w - x), h) * 1.12;
    blob(ctx, x, h - r * 0.4, r * 1.6 + (far - r * 1.6) * flood(p),0.3 * (1 - p) + 0.06, p * 1.2);
    return;
  }

  const p = part(t, COVERED, OPEN);
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'destination-out';
  blob(ctx, w / 2, h / 2, (Math.hypot(w, h) / 2) * 1.2 * opening(p), 0.24 * (1 - p) + 0.05, p * 1.4);
  ctx.globalCompositeOperation = 'source-over';
};

// plays once over the opening screen; onCovered runs when the screen is fully orange
export const splash = (loader, onCovered) => new Promise((done) => {
  const mark = loader.querySelector('.loader__sun');
  if (!loader.isConnected || !mark) return done();
  const box = mark.getBoundingClientRect(), k = box.width / 462;
  const sun = { x: box.left + (661 - 326) * k, y: box.top + (252 - 186) * k, r: 61 * k };
  const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
  const w = loader.clientWidth, h = loader.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = w * dpr; canvas.height = h * dpr;
  ctx.scale(dpr, dpr);
  loader.append(canvas);
  let began = 0, covered = false;
  const frame = (now) => {
    began ||= now;
    const t = now - began;
    draw(ctx, w, h, sun, t);
    mark.style.visibility = 'hidden'; // the canvas has taken over the sun
    if (t >= COVERED && !covered) { covered = true; onCovered(); }
    if (t < TOTAL) requestAnimationFrame(frame); else done();
  };
  requestAnimationFrame(frame);
});
