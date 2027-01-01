// Puntajes: conversión de buenas a puntaje PAES, metas que suben de a poco y nivel estimado.
// Tablas oficiales del DEMRE, PAES de Invierno, Proceso de Admisión 2027 (promedios por número de correctas).
import { state, dayKey } from './store.js';

const P = (x) => x.split(' ').map(Number);
export const TABLAS = {
  M1: P('100 173 196 216 236 255 273 290 305 318 331 345 360 375 389 399 408 417 426 438 452 467 480 490 498 504 511 519 530 543 558 571 582 590 597 603 611 622 635 650 664 676 685 694 704 716 730 746 761 775 789 804 821 840 860 880 903 927 955 986 1000'),
  CIE: P('100 127 144 165 185 204 221 236 250 264 278 293 306 318 327 335 345 355 368 381 393 402 409 415 420 426 435 445 458 470 481 489 494 499 503 507 513 521 533 545 558 568 575 581 585 589 593 600 610 621 634 646 656 663 669 674 681 690 701 714 728 739 749 759 769 780 795 810 825 840 856 874 893 915 938 1000'),
  LEC: P('100 149 172 193 214 234 253 269 284 298 313 330 347 361 373 383 393 404 417 432 447 461 472 480 487 495 504 516 531 546 560 571 580 587 594 603 614 629 644 659 671 680 689 699 711 725 741 758 772 786 799 814 832 852 871 892 913 936 963 991 1000'),
};
export const PRUEBAS = ['M1', 'CIE', 'LEC'];
export const grupo = (s) => (['QUI', 'BIO', 'FIS'].includes(s) ? 'CIE' : s);
export const PAES0 = { fecha: '2027-06-14', confirmada: false, metas: { M1: 850, CIE: 780, LEC: 880 }, fechaF: '2027-11-29', confirmadaF: false, metasF: { M1: 960, CIE: 920, LEC: 920 }, inicio: { M1: 450, CIE: 420, LEC: 600 }, cad: { M1: 1, CIE: 2, LEC: 2 },
  // ponderaciones UC de la Admisión 2027 y último matriculado 2026 (admision.uc.cl)
  carrera: { nombre: 'Química y Farmacia UC', nem: 900, rank: null, corte: 905, pesos: { NEM: 20, RANK: 20, LEC: 10, M1: 35, CIE: 15 } } };
export function paes() { const x = state.settings.paes || {}; return { ...PAES0, ...x, metas: { ...PAES0.metas, ...x.metas }, metasF: { ...PAES0.metasF, ...x.metasF }, carrera: { ...PAES0.carrera, ...x.carrera }, inicio: { ...PAES0.inicio, ...x.inicio }, cad: { ...PAES0.cad, ...x.cad } }; }

/** Puntaje aproximado para unas buenas sobre un total (proporcional a la tabla oficial). */
export function puntaje(s, ok, of) {
  const t = TABLAS[grupo(s)]; if (!t || !(of > 0)) return null;
  const x = Math.max(0, Math.min(1, ok / of)) * (t.length - 1); const i = Math.floor(x);
  return Math.round(t[i] + ((t[i + 1] ?? t[i]) - t[i]) * (x - i));
}
/** Buenas que hacen falta para llegar a un puntaje. */
export function buenasPara(s, pts, of) { for (let i = 0; i <= of; i++) if (puntaje(s, i, of) >= pts) return i; return of; }

const dias = (a, b) => { const f = (k) => { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d); }; return Math.round((f(b) - f(a)) / 864e5); };
const ensayos = () => [...state.topics.values()].filter((x) => !x.deleted && x.id.startsWith('ens-') && x.of > 0).sort((a, b) => (a.date < b.date ? -1 : 1));
/** Ensayos generales de una prueba con su puntaje (el que anotó o el calculado). Los mini no cuentan: miden solo lo visto. */
export const generales = (s) => ensayos().filter((r) => grupo(r.exam?.s) === s && !r.exam.mini).map((r) => ({ ...r, pts: r.points || puntaje(s, r.ok, r.of) }));
/** Nivel actual: promedio de los 3 últimos generales, con más peso en el más nuevo. */
export function nivel(s) {
  const l = generales(s).slice(-3); if (!l.length) return null;
  const w = [[1], [0.35, 0.65], [0.2, 0.3, 0.5]][l.length - 1]; const pts = Math.round(l.reduce((a, r, i) => a + r.pts * w[i], 0));
  const v = l.map((r) => r.pts); const m = Math.max(l.length === 1 ? 40 : 25, Math.round((Math.max(...v) - Math.min(...v)) / 2));
  return { pts, de: Math.max(100, pts - m), a: Math.min(1000, pts + m), n: l.length, fecha: l[l.length - 1].date };
}
/** La rendición que viene: invierno, y después la regular. */
export function proxima(k = dayKey()) { const p = paes(); return k <= p.fecha ? { id: 'inv', nombre: 'PAES de Invierno', fecha: p.fecha, ok: p.confirmada, metas: p.metas } : { id: 'reg', nombre: 'PAES Regular', fecha: p.fechaF, ok: p.confirmadaF, metas: p.metasF }; }
export const metaActual = (s) => proxima().metas[grupo(s)];
/** Meta para una fecha: sube parejo desde donde estás hasta la meta de invierno, y de ahí a la final. */
export function metaEn(s, fecha) {
  const p = paes(); const g = grupo(s); const n = nivel(g); let d0 = n ? n.fecha : '2027-01-04'; let base = n ? n.pts : p.inicio[g];
  const sube = (a, b, x, y) => (x >= y ? x : Math.round((x + (y - x) * Math.max(0, Math.min(1, dias(a, fecha) / Math.max(1, dias(a, b))))) / 10) * 10);
  if (fecha <= p.fecha) return sube(d0, p.fecha, base, p.metas[g]);
  if (d0 < p.fecha) { d0 = p.fecha; base = Math.max(base, p.metas[g]); }
  return Math.max(Math.min(base, p.metasF[g]), sube(d0, p.fechaF, base, p.metasF[g]));
}
export const diasParaPaes = () => dias(dayKey(), proxima().fecha);
/** Puntaje ponderado de la carrera. Si falta alguna prueba, devuelve null. */
export function ponderado(v) { const c = paes().carrera; const x = { NEM: c.nem, RANK: c.rank || c.nem, ...v }; let t = 0; for (const [k, w] of Object.entries(c.pesos)) { if (!(x[k] > 0)) return null; t += (x[k] * w) / 100; } return Math.round(t); }
