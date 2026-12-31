// Estanque: agua en calma, peces koi, nenúfares y hojas que flotan. Todo dibujado en canvas, sin imágenes ni descargas.
// Pensado para no cansar: movimiento lento, 30 cuadros por segundo como máximo y pausa cuando no se ve.

const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

// m: manchas [posición a lo largo 0–1, lado −1..1, largo, ancho, color]
const R = '#DD5535', K = '#2C3038', Y = '#E9A93A';
export const KOI = [
  { id: 'kohaku', tipo: 'Kohaku', nombre: 'Mochi', dias: 0, base: '#FBF6EE', aleta: '#F6EDE2', m: [[.13, .1, .1, .8, R], [.4, -.25, .13, .85, R], [.68, .3, .09, .7, R]], desc: 'Blanco con manchas rojas. El koi más clásico.' },
  { id: 'tancho', tipo: 'Tancho', nombre: 'Luna', dias: 0, base: '#FCF9F3', aleta: '#F3EEE6', m: [[.12, 0, .065, .62, '#D8432F']], desc: 'Blanco entero con un solo círculo rojo en la cabeza.' },
  { id: 'ogon', tipo: 'Yamabuki Ogon', nombre: 'Yuzu', dias: 1, base: '#F0BC4E', aleta: '#F6D383', m: [], brillo: '#FBE3A4', desc: 'Dorado y brillante, de un solo color.' },
  { id: 'sanke', tipo: 'Sanke', nombre: 'Kiko', dias: 3, base: '#FBF6EE', aleta: '#F3EADF', m: [[.12, 0, .09, .75, R], [.42, .15, .16, .8, R], [.3, -.7, .03, .3, K], [.52, .6, .035, .3, K], [.64, -.35, .03, .32, K], [.76, .1, .06, .6, R]], desc: 'Blanco, rojo y pequeños toques de tinta.' },
  { id: 'asagi', tipo: 'Asagi', nombre: 'Brisa', dias: 7, base: '#7D9DB5', aleta: '#E3A17E', m: [[.1, 0, .1, .7, '#DCE6EA'], [.45, 1, .3, .34, '#DB7B52'], [.45, -1, .3, .34, '#DB7B52']], red: '#5B7C95', desc: 'Azul grisáceo con escamas como red y costados naranjos.' },
  { id: 'chagoi', tipo: 'Chagoi', nombre: 'Canela', dias: 10, base: '#A97A4C', aleta: '#B98D62', m: [], red: '#8C6239', desc: 'Color té. Tiene fama de ser el más amistoso.' },
  { id: 'showa', tipo: 'Showa', nombre: 'Sumi', dias: 14, base: '#363A42', aleta: '#565B64', m: [[.12, .2, .1, .7, R], [.32, -.35, .09, .7, '#F6F0E6'], [.48, .3, .12, .8, R], [.66, -.2, .08, .8, '#F6F0E6'], [.8, .3, .06, .7, R]], desc: 'Negro con rojo y blanco, como una pintura.' },
  { id: 'benigoi', tipo: 'Benigoi', nombre: 'Copihue', dias: 21, base: '#D94F35', aleta: '#E67A5C', m: [], brillo: '#EC7A5B', desc: 'Rojo intenso de la cabeza a la cola.' },
  { id: 'shusui', tipo: 'Shusui', nombre: 'Lluvia', dias: 30, base: '#B9CBD6', aleta: '#E8B497', m: [[.5, 0, .36, .22, '#4F6E88'], [.45, .95, .26, .3, '#E08A5E'], [.45, -.95, .26, .3, '#E08A5E']], desc: 'Celeste con una línea azul en el lomo.' },
  { id: 'utsuri', tipo: 'Ki Utsuri', nombre: 'Colmena', dias: 45, base: '#33363D', aleta: '#5A5748', m: [[.12, -.2, .08, .7, Y], [.3, .35, .09, .75, Y], [.5, -.3, .1, .8, Y], [.7, .25, .09, .8, Y]], desc: 'Negro y amarillo.' },
  { id: 'bekko', tipo: 'Shiro Bekko', nombre: 'Dominó', dias: 60, base: '#FAF6EF', aleta: '#EFE9E0', m: [[.28, .4, .04, .4, K], [.4, -.45, .045, .42, K], [.55, .3, .05, .42, K], [.7, -.3, .04, .4, K], [.82, .3, .03, .4, K]], desc: 'Blanco con pecas negras.' },
  { id: 'platino', tipo: 'Purachina', nombre: 'Nieve', dias: 80, base: '#EEF1F3', aleta: '#FBFCFD', m: [], brillo: '#FFFFFF', desc: 'Platinado, parece de luna.' },
  { id: 'hariwake', tipo: 'Hariwake', nombre: 'Miel', dias: 100, base: '#F7F4EE', aleta: '#F7E2AE', m: [[.13, 0, .1, .8, Y], [.42, .2, .14, .85, Y], [.7, -.2, .1, .8, Y]], brillo: '#FFF6DC', desc: 'Platino con manchas de miel.' },
  { id: 'mariposa', tipo: 'Koi mariposa', nombre: 'Lavanda', dias: 130, base: '#D9CFEA', aleta: '#C3B4E0', m: [[.14, .1, .09, .7, '#8E7BBE'], [.45, -.2, .13, .75, '#8E7BBE'], [.72, .2, .08, .7, '#8E7BBE']], largo: 1.75, desc: 'Aletas largas como velos. La más especial.' },
];
export const koiById = (id) => KOI.find((k) => k.id === id) || KOI[0];

const N = 13; // vértebras
const PERFIL = [.52, .8, .95, 1, 1, .97, .9, .8, .68, .55, .42, .31, .22];

class Koi {
  constructor(def, x, y, len, i) {
    this.def = def; this.len = len; this.seg = len / (N - 1); this.w = len * .125;
    this.a = Math.random() * TAU; this.v = 0; this.f = Math.random() * 10; this.i = i;
    this.p = Array.from({ length: N }, (_, k) => [x - Math.cos(this.a) * k * this.seg, y - Math.sin(this.a) * k * this.seg]);
    this.meta = null; this.t = 0; this.giro = 0; this.hondo = .86 + .14 * Math.random();
  }

  mover(dt, w, hh, S) {
    const [x, y] = this.p[0];
    this.t -= dt;
    const comida = S.comida.length ? S.comida.reduce((b, c) => (Math.hypot(c.x - x, c.y - y) < Math.hypot(b.x - x, b.y - y) ? c : b)) : null;
    if (comida && S.anima) { this.meta = [comida.x, comida.y]; this.t = 1; if (Math.hypot(comida.x - x, comida.y - y) < this.len * .13) { S.comida.splice(S.comida.indexOf(comida), 1); S.onda(comida.x, comida.y, 16); } }
    else if (this.t <= 0 || !this.meta || Math.hypot(this.meta[0] - x, this.meta[1] - y) < this.len * .5) { this.meta = S.punto(this); this.t = 7 + Math.random() * 9; }
    let want = Math.atan2(this.meta[1] - y, this.meta[0] - x);
    // se separan entre ellos con suavidad
    for (const o of S.koi) if (o !== this && !comida) { const dx = x - o.p[2][0], dy = y - o.p[2][1], d = Math.hypot(dx, dy); if (d < this.len * .7 && d > 1) want += angDiff(want, Math.atan2(dy, dx)) * .45 * (1 - d / (this.len * .7)); }
    const giro = clamp(angDiff(this.a, want), -1, 1) * (comida ? 1.6 : .5) * S.vel;
    this.giro = lerp(this.giro, giro, Math.min(1, dt * 1.6));
    this.a += this.giro * dt;
    const crucero = this.len * (comida ? .75 : .19) * S.vel * (.85 + .3 * Math.sin(S.time * .23 + this.i * 2));
    this.v = lerp(this.v, crucero, Math.min(1, dt * .9));
    this.f += dt * (1.5 + this.v / this.len * 7);
    const nado = Math.sin(this.f) * .16;
    this.p[0] = [x + Math.cos(this.a + nado) * this.v * dt, y + Math.sin(this.a + nado) * this.v * dt];
    this.cola();
  }

  cola() {
    let prev = this.a + Math.sin(this.f) * .05;
    for (let i = 1; i < N; i++) {
      const [ax, ay] = this.p[i - 1]; let [bx, by] = this.p[i];
      let ang = Math.atan2(ay - by, ax - bx);
      const lim = i < 4 ? .13 : .22; const d = angDiff(prev, ang);
      ang = prev + clamp(d, -lim, lim); prev = ang;
      this.p[i] = [ax - Math.cos(ang) * this.seg, ay - Math.sin(ang) * this.seg];
    }
  }

  /** Columna con la ondulación del nado aplicada. */
  columna() {
    const c = []; const q = this.p;
    for (let i = 0; i < N; i++) {
      const a = i === 0 ? Math.atan2(q[0][1] - q[1][1], q[0][0] - q[1][0]) : Math.atan2(q[i - 1][1] - q[i][1], q[i - 1][0] - q[i][0]);
      const u = i / (N - 1); const o = Math.sin(this.f - u * 4.2) * this.w * .42 * u * u;
      c.push([q[i][0] - Math.sin(a) * o, q[i][1] + Math.cos(a) * o, a]);
    }
    return c;
  }

  dibujar(g, S) {
    const c = this.columna(), W = this.w, d = this.def;
    const lado = (i, s, k = 1) => [c[i][0] - Math.sin(c[i][2]) * W * PERFIL[i] * s * k, c[i][1] + Math.cos(c[i][2]) * W * PERFIL[i] * s * k];
    const cuerpo = new Path2D();
    const h = c[0], nariz = [h[0] + Math.cos(h[2]) * W * .85, h[1] + Math.sin(h[2]) * W * .85];
    const L = [], D = []; for (let i = 0; i < N; i++) { L.push(lado(i, 1)); D.push(lado(i, -1)); }
    const pts = [nariz, ...L, ...D.reverse()];
    const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    let p0 = m(pts[pts.length - 1], pts[0]); cuerpo.moveTo(...p0);
    for (let i = 0; i < pts.length; i++) { const n = pts[(i + 1) % pts.length]; cuerpo.quadraticCurveTo(...pts[i], ...m(pts[i], n)); }
    cuerpo.closePath();
    // cola
    const e = c[N - 1], bat = Math.sin(this.f - 4.6) * .38, LL = (d.largo || 1), tl = this.len * .24 * LL;
    const colaP = new Path2D(); const at = (a, r) => [e[0] - Math.cos(a) * r, e[1] - Math.sin(a) * r]; const ta = e[2] + bat * .7;
    colaP.moveTo(...lado(N - 1, 1)); colaP.quadraticCurveTo(...at(ta - .75, tl * .5), ...at(ta - .42 - bat * .25, tl)); colaP.quadraticCurveTo(...at(ta - .1, tl * .66), ...at(ta, tl * .52)); colaP.quadraticCurveTo(...at(ta + .1, tl * .66), ...at(ta + .42 - bat * .25, tl)); colaP.quadraticCurveTo(...at(ta + .75, tl * .5), ...lado(N - 1, -1)); colaP.closePath();
    // aletas
    const aleta = (i, s, l, ab, an) => { const b = lado(i, s, .8), a = c[i][2] + Math.PI - s * (ab + Math.sin(this.f * .8 + i) * .13) * 1; const f = new Path2D(); const q = (k, r) => [b[0] + Math.cos(a + k * s) * r, b[1] + Math.sin(a + k * s) * r]; f.moveTo(...b); f.quadraticCurveTo(...q(-an, l * .7), ...q(-an * .5, l)); f.quadraticCurveTo(...q(an * .2, l * 1.06), ...q(an * .75, l * .72)); f.quadraticCurveTo(...q(an, l * .3), ...lado(i + 1, s, .8)); f.closePath(); return f; };
    const fins = [aleta(3, 1, this.len * .19 * LL, .95, .55), aleta(3, -1, this.len * .19 * LL, .95, .55), aleta(7, 1, this.len * .11 * LL, .7, .5), aleta(7, -1, this.len * .11 * LL, .7, .5)];
    // sombra en el fondo
    g.save(); g.translate(this.len * .07, this.len * .11); g.globalAlpha = S.pal.sombraA; g.fillStyle = S.pal.sombra; g.fill(cuerpo); g.fill(colaP); fins.forEach((f) => g.fill(f)); g.restore();
    g.save(); g.globalAlpha = this.hondo;
    g.fillStyle = d.aleta; g.strokeStyle = 'rgba(120,90,70,.16)'; g.lineWidth = .7;
    g.globalAlpha = this.hondo * .74; fins.forEach((f) => { g.fill(f); g.stroke(f); }); g.fill(colaP); g.stroke(colaP);
    // rayos de la cola
    g.globalAlpha = this.hondo * .3; g.beginPath(); for (const k of [-.34, -.2, .2, .34]) { g.moveTo(...e); g.lineTo(...at(ta + k - bat * .2, tl * .8)); } g.stroke();
    g.globalAlpha = this.hondo; g.fillStyle = d.base; g.fill(cuerpo);
    g.save(); g.clip(cuerpo);
    for (const [u, v, ru, rv, col] of d.m) {
      const fi = u * (N - 1), i = Math.min(N - 2, Math.floor(fi)), t = fi - i; const x = lerp(c[i][0], c[i + 1][0], t), y = lerp(c[i][1], c[i + 1][1], t), a = c[i][2], hw = W * lerp(PERFIL[i], PERFIL[i + 1], t);
      const cx = x - Math.sin(a) * hw * v, cy = y + Math.cos(a) * hw * v; g.fillStyle = col; g.beginPath();
      for (let k = 0; k <= 9; k++) { const th = k / 9 * TAU, r = 1 + .16 * Math.sin(th * 3 + u * 20) + .08 * Math.sin(th * 2 + v * 9); const lx = Math.cos(th) * ru * this.len * r, ly = Math.sin(th) * rv * W * r; const X = cx + lx * Math.cos(a) - ly * Math.sin(a), Yy = cy + lx * Math.sin(a) + ly * Math.cos(a); if (k === 0) g.moveTo(X, Yy); else { const th0 = (k - .5) / 9 * TAU, r0 = 1.1 + .16 * Math.sin(th0 * 3 + u * 20), qx = Math.cos(th0) * ru * this.len * r0, qy = Math.sin(th0) * rv * W * r0; g.quadraticCurveTo(cx + qx * Math.cos(a) - qy * Math.sin(a), cy + qx * Math.sin(a) + qy * Math.cos(a), X, Yy); } }
      g.fill();
    }
    if (d.red) { g.strokeStyle = d.red; g.globalAlpha = .45; g.lineWidth = Math.max(.6, this.len * .008); for (let i = 3; i < N - 1; i++) for (const s of [-.55, 0, .55]) { const [x, y] = lado(i, s), a = c[i][2]; g.beginPath(); g.arc(x, y, W * .3 * PERFIL[i] + .5, a - 1.1, a + 1.1); g.stroke(); } g.globalAlpha = this.hondo; }
    // luz en el lomo y borde suave
    const lomo = new Path2D(); lomo.moveTo(c[1][0], c[1][1]); for (let i = 2; i < N; i++) lomo.lineTo(c[i][0], c[i][1]);
    g.strokeStyle = d.brillo || '#fff'; g.lineCap = 'round'; g.lineJoin = 'round'; for (const [q, al] of [[.95, .5], [.6, .5], [.28, .6]]) { g.globalAlpha = (d.brillo ? .42 : .16) * al; g.lineWidth = W * q; g.stroke(lomo); }
    g.globalAlpha = .2; g.strokeStyle = '#5b3a2a'; g.lineWidth = W * .3; g.stroke(cuerpo);
    g.restore();
    // aleta del lomo
    g.globalAlpha = this.hondo * .55; g.strokeStyle = d.aleta; g.lineWidth = Math.max(1, W * .2); g.beginPath(); g.moveTo(c[4][0], c[4][1]); for (let i = 5; i < 9; i++) g.lineTo(c[i][0], c[i][1]); g.stroke();
    // ojos y bigotes
    g.globalAlpha = this.hondo; g.fillStyle = '#23262B'; for (const s of [1, -1]) { const [x, y] = [h[0] + Math.cos(h[2]) * W * .22 - Math.sin(h[2]) * W * .5 * s, h[1] + Math.sin(h[2]) * W * .22 + Math.cos(h[2]) * W * .5 * s]; g.beginPath(); g.arc(x, y, Math.max(.9, W * .11), 0, TAU); g.fill(); }
    g.strokeStyle = d.aleta; g.lineWidth = Math.max(.6, W * .07); g.beginPath(); for (const s of [1, -1]) { const a = h[2] + s * .55; g.moveTo(nariz[0] - Math.sin(h[2]) * W * .16 * s, nariz[1] + Math.cos(h[2]) * W * .16 * s); g.lineTo(nariz[0] + Math.cos(a) * W * .42, nariz[1] + Math.sin(a) * W * .42); } g.stroke();
    g.restore();
  }
}

// ───────── plantas ─────────
function hojaNenufar(r, pal, k) { // hoja con corte y nervaduras, se dibuja una vez y se reutiliza
  const z = 2, c = document.createElement('canvas'); c.width = c.height = Math.ceil(r * 2.3 * z); const g = c.getContext('2d'); g.scale(z, z); g.translate(r * 1.15, r * 1.15);
  const f = new Path2D(); const ab = .2; f.moveTo(0, 0); for (let i = 0; i <= 40; i++) { const a = ab + i / 40 * (TAU - ab * 2), q = r * (1 + .018 * Math.sin(a * 7 + k) + .012 * Math.sin(a * 13)); f.lineTo(Math.cos(a) * q, Math.sin(a) * q); } f.closePath();
  const gr = g.createRadialGradient(-r * .2, -r * .25, r * .1, 0, 0, r); gr.addColorStop(0, pal.hoja2); gr.addColorStop(1, pal.hoja); g.fillStyle = gr; g.fill(f);
  g.save(); g.clip(f); g.strokeStyle = pal.nervio; g.lineWidth = Math.max(.7, r * .02); g.globalAlpha = .55; g.beginPath(); for (let i = 0; i < 11; i++) { const a = ab + .22 + i / 10 * (TAU - ab * 2 - .44); g.moveTo(0, 0); g.quadraticCurveTo(Math.cos(a + .06) * r * .5, Math.sin(a + .06) * r * .5, Math.cos(a) * r, Math.sin(a) * r); } g.stroke();
  g.globalAlpha = .35; g.lineWidth = r * .07; g.strokeStyle = pal.borde; g.stroke(f); g.restore();
  return c;
}
function flor(g, x, y, r, ab, pal, giro) { // ab: 0 botón cerrado, 1 abierta
  g.save(); g.translate(x, y); g.rotate(giro);
  const capa = (n, l, an, col, off) => { g.fillStyle = col; for (let i = 0; i < n; i++) { g.save(); g.rotate(i / n * TAU + off); const L2 = l * lerp(.45, 1, ab), A = an * lerp(.55, 1, ab); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(L2 * .3, -A, L2 * .75, -A, L2, 0); g.bezierCurveTo(L2 * .75, A, L2 * .3, A, 0, 0); g.fill(); g.strokeStyle = pal.flor3; g.globalAlpha = .35; g.lineWidth = .6; g.stroke(); g.globalAlpha = 1; g.restore(); } };
  capa(8, r, r * .3, pal.flor2, 0); capa(8, r * .78, r * .26, pal.flor, .39);
  if (ab > .3) { capa(6, r * .5 * ab, r * .18, pal.flor4, .2); g.fillStyle = '#F2C14E'; g.beginPath(); g.arc(0, 0, r * .16 * ab, 0, TAU); g.fill(); }
  g.restore();
}
function petalo(g, tipo, r, pal) {
  g.beginPath();
  if (tipo === 'cerezo') { g.moveTo(-r, 0); g.bezierCurveTo(-r * .4, -r * .9, r * .7, -r * .8, r, -r * .15); g.lineTo(r * .78, 0); g.lineTo(r, r * .15); g.bezierCurveTo(r * .7, r * .8, -r * .4, r * .9, -r, 0); g.fillStyle = pal.petalo; g.fill(); }
  else if (tipo === 'arce') { for (let i = 0; i <= 10; i++) { const a = -Math.PI * .86 + i / 10 * Math.PI * 1.72, q = i % 2 === 0 ? r * (1.25 - Math.abs(i - 5) * .085) : r * .5; const X = Math.cos(a) * q, Yy = Math.sin(a) * q; if (i) g.lineTo(X, Yy); else g.moveTo(X, Yy); } g.closePath(); g.fillStyle = pal.arce; g.fill(); g.strokeStyle = pal.arce; g.lineWidth = r * .12; g.beginPath(); g.moveTo(-r * .2, 0); g.lineTo(-r * 1.3, r * .1); g.stroke(); }
  else { g.moveTo(-r * 1.2, 0); g.quadraticCurveTo(0, -r * .75, r * 1.2, 0); g.quadraticCurveTo(0, r * .75, -r * 1.2, 0); g.fillStyle = pal.suelta; g.fill(); g.strokeStyle = pal.nervio; g.globalAlpha *= .6; g.lineWidth = .7; g.beginPath(); g.moveTo(-r * 1.2, 0); g.lineTo(r * 1.1, 0); g.stroke(); }
}

// ───────── aguas ─────────
export const AGUAS = {
  jade: { nombre: 'Jade', c1: '#CFE6DD', c2: '#9CCBBF', luz: '#FFFFFF', sombra: '#2F6B62', sombraA: .15 },
  cielo: { nombre: 'Cielo', c1: '#D8E8F0', c2: '#A6C9DA', luz: '#FFFFFF', sombra: '#35617A', sombraA: .15 },
  te: { nombre: 'Té verde', c1: '#E3E8CC', c2: '#BFCB9C', luz: '#FFFDF0', sombra: '#5C6A35', sombraA: .15 },
  atardecer: { nombre: 'Atardecer', c1: '#F7DFCF', c2: '#E5B7A6', luz: '#FFF6EA', sombra: '#8A4E44', sombraA: .14 },
  lila: { nombre: 'Lila', c1: '#E6E0F1', c2: '#C2B8DC', luz: '#FFFFFF', sombra: '#574A80', sombraA: .14 },
  brasa: { nombre: 'Brasa', c1: '#3B2D25', c2: '#241A15', luz: '#F0C79A', sombra: '#0C0705', sombraA: .38, oscuro: true },
  noche: { nombre: 'Noche', c1: '#1C3B40', c2: '#0F252B', luz: '#9FD8D0', sombra: '#04090B', sombraA: .4, oscuro: true },
};
const PLANTAS = { hoja: '#5E9468', hoja2: '#86B47F', nervio: '#D5E6C4', borde: '#4A7B57', flor: '#F6C6D2', flor2: '#EBA5B9', flor3: '#C9738E', flor4: '#FCE6EA', petalo: '#F3B9C8', arce: '#CC6A40', suelta: '#8DAE6A' };
const PLANTAS_N = { hoja: '#2F5B4A', hoja2: '#43785C', nervio: '#7FA98B', borde: '#244A3C', flor: '#E2A6BA', flor2: '#C27E98', flor3: '#8A4C66', flor4: '#F0C9D4', petalo: '#D49AAE', arce: '#B4613F', suelta: '#5E8353' };

/** Estación del hemisferio sur. */
export function estacion(d = new Date()) { const m = d.getMonth(); return m < 2 || m === 11 ? 'loto' : m < 5 ? 'arce' : m < 8 ? 'luciernagas' : 'cerezo'; }

/**
 * Crea un estanque dentro de un elemento. El elemento puede moverse de lugar en la página sin perder los peces.
 * opt: { koi:[ids], agua, decor, ritmo:'quieto'|'suave'|'vivo', flores, evitar:()=>rect|null, tactil, plantas, tam }
 */
export function crearEstanque(opt = {}) {
  const el = document.createElement('canvas'); el.className = 'estanque'; el.setAttribute('role', 'img'); el.setAttribute('aria-label', 'Estanque con peces koi');
  const g = el.getContext('2d'); const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  let w = 0, hh = 0, dpr = 1, raf = 0, last = 0, visible = false, vivo = true, o = { koi: ['kohaku', 'tancho'], agua: 'jade', decor: 'loto', ritmo: 'suave', flores: 0, plantas: true, tactil: true, ...opt };
  const S = { koi: [], comida: [], ondas: [], time: Math.random() * 100, vel: 1, anima: true, pal: AGUAS.jade, onda(x, y, r = 40) { S.ondas.push({ x, y, r, t: 0 }); if (S.ondas.length > 12) S.ondas.shift(); }, punto };
  let calidad = 2, costo = 0, cuadros = 0, uso = performance.now(); // si el equipo es lento, baja la calidad solo
  let hojas = [], sueltas = [], luces = [], pl = PLANTAS, fondo = null, abiertas = o.flores;

  function zona() { const z = o.evitar && o.evitar(); if (!z) return null; const b = el.getBoundingClientRect(); return b.width ? { x: z.left - b.left, y: z.top - b.top, w: z.width, h: z.height } : null; }
  let zonaC = null;
  function punto(k) { // un lugar tranquilo: lejos del borde y del texto
    const mg = Math.min(k.len * .55, Math.min(w, hh) * .3); let best = [w / 2, hh / 2];
    for (let i = 0; i < 40; i++) { const x = mg + Math.random() * (w - mg * 2), y = mg + Math.random() * (hh - mg * 2); best = [x, y]; const z = zonaC; if (!z || x < z.x - 10 || x > z.x + z.w + 20 || y < z.y - 10 || y > z.y + z.h + 10) break; }
    return best;
  }
  function plantar() {
    const m = Math.min(w, hh), u = clamp(m * .15, 20, 46); hojas = []; if (!o.plantas) return;
    const poner = (x, y, r, fl) => hojas.push({ x: x * w, y: y * hh, r: r * u, k: hojas.length * 1.7, a: hojas.length * 2.1, img: hojaNenufar(r * u, pl, hojas.length), fl });
    const ancho = w > hh * 1.45;
    const P = o.disposicion === 'aro' ? [[.2, .2, .62, 1], [.8, .8, .7, 1], [.84, .24, .55, 1], [.18, .78, .4]] : ancho
      ? [[.955, .14, 1.15, 1], [.88, .02, .8], [.99, .42, .75], [.93, .93, 1.05, 1], [.84, 1.0, .75], [.64, .98, .8, 1], [.6, .03, .62, 1], [.52, .97, .5], [.755, .06, .5], [.99, .73, .55, 1]]
      : [[.93, .07, 1.1, 1], [.77, 0, .7], [1, .24, .75, 1], [.03, .25, .85, 1], [.13, .33, .5], [.62, .005, .55, 1], [.98, .4, .6, 1], [.03, 1, .7]];
    let nf = 0; P.forEach(([x, y, r, f]) => poner(x, y, r, f ? nf++ : -1));
  }
  function soltar() {
    const t = o.decor === 'auto' ? estacion() : o.decor; const n = Math.round(clamp(w * hh / 26000, 4, 11)); sueltas = []; luces = [];
    if (t === 'luciernagas') { luces = Array.from({ length: n + 5 }, () => ({ x: Math.random() * w, y: Math.random() * hh, f: Math.random() * TAU, s: .3 + Math.random() * .5 })); return; }
    if (t === 'nada') return; const cuantas = t === 'loto' ? Math.ceil(n * .5) : n;
    sueltas = Array.from({ length: cuantas }, () => ({ t, x: Math.random() * w, y: Math.random() * hh, a: Math.random() * TAU, r: t === 'arce' ? 7 + Math.random() * 4 : 4.5 + Math.random() * 3, v: 2 + Math.random() * 3, g: (Math.random() - .5) * .16, f: Math.random() * TAU }));
  }
  function poblar() {
    const m = Math.min(w, hh * 1.5), len = clamp(m * (o.tam || .24), 44, 128); const antes = new Map(S.koi.map((k) => [k.def.id, k]));
    S.koi = o.koi.map((id, i) => { const def = koiById(id), L = len * (.86 + (i * 37 % 10) / 32); const v = antes.get(id); if (v && Math.abs(v.len - L) < 14) return v; const [x, y] = punto({ len: L }); const k = new Koi(def, x, y, L, i); for (let j = 0; j < 40; j++) k.mover(.05, w, hh, { ...S, comida: [], koi: [] }); return k; });
  }
  function colores() { const A = AGUAS[o.agua] || AGUAS.jade; S.pal = A; pl = A.oscuro ? PLANTAS_N : PLANTAS; S.vel = o.ritmo === 'vivo' ? 1.45 : o.ritmo === 'lento' ? .6 : 1; S.anima = o.ritmo !== 'quieto' && !quieto.matches; fondo = null; }
  function medir() {
    const r = el.parentElement?.getBoundingClientRect(); if (!r || r.width < 20 || r.height < 20) return false; const nw = Math.round(r.width), nh = Math.round(r.height), nd = Math.min(calidad, w * hh > 250000 ? 1.5 : 2, devicePixelRatio || 1);
    if (nw === w && nh === hh && nd === dpr) return true; const fx = w ? nw / w : 1, fy = hh ? nh / hh : 1; w = nw; hh = nh; dpr = nd; el.width = w * dpr; el.height = hh * dpr; fondo = null; zonaC = zona();
    S.koi.forEach((k) => { const dx = k.p[0][0] * (fx - 1), dy = k.p[0][1] * (fy - 1); k.p = k.p.map(([x, y]) => [x + dx, y + dy]); k.meta = null; }); plantar(); soltar(); poblar(); return true;
  }
  function agua() {
    if (!fondo) { fondo = g.createLinearGradient(0, 0, w * .35, hh); fondo.addColorStop(0, S.pal.c1); fondo.addColorStop(1, S.pal.c2); }
    g.fillStyle = fondo; g.fillRect(0, 0, w, hh);
    // reflejos: ondas anchas, muy tenues
    g.strokeStyle = S.pal.luz; g.lineCap = 'round'; const n = Math.ceil(hh / 46);
    for (let i = 0; i < n; i++) { g.globalAlpha = (S.pal.oscuro ? .035 : .13) + .03 * Math.sin(S.time * .3 + i); g.lineWidth = 5 + 5 * Math.sin(i * 1.9 + S.time * .12); if (g.lineWidth < 1) g.lineWidth = 1; g.beginPath(); const y0 = (i + .5) * 46; for (let x = -20; x <= w + 40; x += 36) { const y = y0 + Math.sin(x * .013 + i * 1.7 + S.time * .22) * 13 + Math.sin(x * .031 - S.time * .17 + i) * 6; if (x < 0) g.moveTo(x, y); else g.lineTo(x, y); } g.stroke(); }
    g.globalAlpha = 1;
  }
  function pintar() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); agua();
    S.koi.forEach((k) => k.dibujar(g, S));
    for (const c of S.comida) { g.fillStyle = '#B57B45'; g.beginPath(); g.arc(c.x, c.y, 2.6, 0, TAU); g.fill(); }
    for (const q of S.ondas) { const e = q.t / 2.4; g.strokeStyle = S.pal.luz; g.globalAlpha = (1 - e) * (S.pal.oscuro ? .35 : .7); g.lineWidth = 1.4; for (const k of [1, .62]) { g.beginPath(); g.ellipse(q.x, q.y, q.r * e * k + 2, q.r * e * k * .86 + 2, 0, 0, TAU); g.stroke(); } } g.globalAlpha = 1;
    for (const h of hojas) {
      const bx = h.x + Math.sin(S.time * .22 + h.k) * 2.2, by = h.y + Math.cos(S.time * .19 + h.k) * 2, a = h.a + Math.sin(S.time * .13 + h.k) * .07;
      g.save(); g.translate(bx + h.r * .1, by + h.r * .16); g.globalAlpha = S.pal.sombraA * .9; g.fillStyle = S.pal.sombra; g.beginPath(); g.arc(0, 0, h.r * .98, 0, TAU); g.fill(); g.restore();
      g.save(); g.translate(bx, by); g.rotate(a); g.drawImage(h.img, -h.r * 1.15, -h.r * 1.15, h.r * 2.3, h.r * 2.3); g.restore();
      if (h.fl >= 0 && h.fl < 5) { const ab = clamp(abiertas - h.fl, 0, 1); flor(g, bx + h.r * .2, by - h.r * .12, h.r * lerp(.4, .72, ab), ab, pl, h.k); }
    }
    for (const s of sueltas) { g.save(); g.translate(s.x + 2, s.y + 3); g.rotate(s.a); g.globalAlpha = S.pal.sombraA * .8; const sm = { petalo: S.pal.sombra, arce: S.pal.sombra, suelta: S.pal.sombra, nervio: S.pal.sombra }; petalo(g, s.t, s.r, sm); g.restore(); g.save(); g.translate(s.x, s.y); g.rotate(s.a); g.globalAlpha = .95; petalo(g, s.t, s.r, pl); g.restore(); }
    for (const l of luces) { const b = .5 + .5 * Math.sin(S.time * l.s * 1.4 + l.f); const gr = g.createRadialGradient(l.x, l.y, 0, l.x, l.y, 11); const cc = S.pal.oscuro ? '255,226,140' : '255,240,170'; gr.addColorStop(0, `rgba(${cc},${.95 * b})`); gr.addColorStop(.25, `rgba(${cc},${.4 * b})`); gr.addColorStop(1, `rgba(${cc},0)`); g.fillStyle = gr; g.fillRect(l.x - 11, l.y - 11, 22, 22); }
    g.globalAlpha = 1;
  }
  function paso(dt) {
    S.time += dt * S.vel; S.koi.forEach((k) => k.mover(dt, w, hh, S));
    abiertas = lerp(abiertas, o.flores, Math.min(1, dt * .8));
    S.ondas = S.ondas.filter((q) => (q.t += dt) < 2.4);
    for (const s of sueltas) { s.x += Math.cos(S.time * .1 + s.f) * dt * 1.6 + s.v * dt * .5; s.y += s.v * dt * .55; s.a += s.g * dt; if (s.y > hh + 14) { s.y = -14; s.x = Math.random() * w; } if (s.x > w + 14) s.x = -14; }
    for (const l of luces) { l.x += Math.sin(S.time * l.s * .5 + l.f) * dt * 7; l.y += Math.cos(S.time * l.s * .4 + l.f * 2) * dt * 6; l.x = (l.x + w) % w; l.y = (l.y + hh) % hh; }
    if (Math.random() < dt * .07) S.onda(Math.random() * w, Math.random() * hh, 26);
  }
  function bucle(ts) {
    raf = 0; if (!vivo || !el.isConnected) return; const pendiente = ts - last;
    if (pendiente >= (o.cuadros ? 1000 / o.cuadros : calidad < 1.5 ? 48 : 38) - 4) {
      const dt = Math.min(.09, pendiente / 1000), t0 = performance.now(); last = ts; if (medir()) { paso(dt); pintar(); }
      costo += performance.now() - t0; if (++cuadros === 40) { if (costo / 40 > 13 && calidad > 1) calidad = calidad > 1.5 ? 1.4 : 1; cuadros = 0; costo = 0; }
    }
    if (visible && !document.hidden && S.anima && (o.siempre || performance.now() - uso < 150000)) raf = requestAnimationFrame(bucle);
  }
  function arrancar() { if (!vivo || !el.isConnected) return; if (!medir()) return; if (!S.anima) { abiertas = o.flores; pintar(); return; } if (!raf && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(bucle); } }
  const io = new IntersectionObserver((es) => { visible = es[es.length - 1].isIntersecting; if (visible) { zonaC = zona(); arrancar(); } }); io.observe(el);
  const ro = new ResizeObserver(() => { if (el.isConnected) { medir(); zonaC = zona(); if (w) pintar(); } });
  const onVis = () => { if (!document.hidden) { uso = performance.now(); arrancar(); } }; document.addEventListener('visibilitychange', onVis);
  const onUso = () => { uso = performance.now(); if (!raf) arrancar(); }; for (const ev of ['pointerdown', 'scroll', 'keydown', 'pointermove']) addEventListener(ev, onUso, { passive: true }); // tras 2 min y medio sin tocar nada, se detiene y ahorra batería
  function comer(x, y) { S.onda(x, y, 46); if (!S.anima) { pintar(); return; } for (let i = 0; i < 4 && S.comida.length < 14; i++) S.comida.push({ x: clamp(x + (Math.random() - .5) * 40, 8, w - 8), y: clamp(y + (Math.random() - .5) * 34, 8, hh - 8) }); arrancar(); }
  const onTap = (e) => { const b = el.getBoundingClientRect(); comer(e.clientX - b.left, e.clientY - b.top); }; el.addEventListener('click', (e) => { if (o.tactil) onTap(e); });
  colores();
  return {
    el,
    montar(caja) { caja.prepend(el); ro.disconnect(); ro.observe(caja); requestAnimationFrame(() => { zonaC = zona(); if (medir()) pintar(); }); return this; },
    ajustar(n) { const cambioKoi = n.koi && n.koi.join() !== o.koi.join(), cambioAgua = n.agua && n.agua !== o.agua, cambioDec = n.decor && n.decor !== o.decor; o = { ...o, ...n }; colores(); if (w) { if (cambioAgua || 'plantas' in n) plantar(); if (cambioDec) soltar(); if (cambioKoi) poblar(); zonaC = zona(); pintar(); arrancar(); } return this; },
    comer: () => comer(w * (.55 + Math.random() * .3), hh * (.35 + Math.random() * .3)),
    destruir() { vivo = false; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); document.removeEventListener('visibilitychange', onVis); for (const ev of ['pointerdown', 'scroll', 'keydown', 'pointermove']) removeEventListener(ev, onUso); el.remove(); },
  };
}

/** Retrato quieto de un koi, para la colección. */
export function retratoKoi(id, w = 132, h = 72, agua = 'jade') {
  const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; c.style.width = w + 'px'; c.style.height = h + 'px'; const g = c.getContext('2d'); g.scale(2, 2);
  const k = new Koi(koiById(id), w * .78, h * .5, w * .56, 0); k.a = -.12; k.f = 1.1; k.hondo = 1; k.p = Array.from({ length: N }, (_, i) => [w * .78 - i * k.seg, h * .5 + Math.sin(i * .42) * h * .055]); k.dibujar(g, { pal: AGUAS[agua] || AGUAS.jade }); return c;
}
