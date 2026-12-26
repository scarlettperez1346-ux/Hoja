// FSRS (Free Spaced Repetition Scheduler) — versión 4.5 con parámetros por defecto,
// más la actualización de corto plazo de FSRS-5 para los pasos de aprendizaje.
// Calificaciones: 1 Otra vez · 2 Difícil · 3 Bien · 4 Fácil

export const DEFAULT_W = [
  0.4872, 1.4003, 3.7145, 13.8206, 5.1618, 1.2298, 0.8975, 0.031,
  1.6474, 0.1367, 1.0461, 2.1072, 0.0793, 0.3246, 1.587, 0.2272, 2.8755,
];
const W17 = 0.5034;
const W18 = 0.6567;
const DECAY = -0.5;
const FACTOR = 19 / 81;
const MIN = 60 * 1000;
const DAY = 24 * 60 * MIN;

export const LEARN_STEPS = [1, 10];   // minutos
export const RELEARN_STEPS = [10];    // minutos

const clampD = (d) => Math.min(10, Math.max(1, d));
const initD = (g, w) => clampD(w[4] - (g - 3) * w[5]);

function nextD(d, g, w) {
  const dd = d - w[6] * (g - 3);
  return clampD(w[7] * initD(3, w) + (1 - w[7]) * dd);
}

export function retrievability(elapsedDays, s) {
  if (!s || s <= 0) return 0;
  return Math.pow(1 + FACTOR * elapsedDays / s, DECAY);
}

function recallS(d, s, r, g, w) {
  const hard = g === 2 ? w[15] : 1;
  const easy = g === 4 ? w[16] : 1;
  return s * (1 + Math.exp(w[8]) * (11 - d) * Math.pow(s, -w[9]) * (Math.exp((1 - r) * w[10]) - 1) * hard * easy);
}

function forgetS(d, s, r, w) {
  const sf = w[11] * Math.pow(d, -w[12]) * (Math.pow(s + 1, w[13]) - 1) * Math.exp((1 - r) * w[14]);
  return Math.max(0.1, Math.min(s, sf));
}

const shortS = (s, g) => Math.max(0.1, s * Math.exp(W17 * (g - 3 + W18)));

export function intervalDays(s, retention = 0.9, max = 36500) {
  const i = (s / FACTOR) * (Math.pow(retention, 1 / DECAY) - 1);
  return Math.min(max, Math.max(1, Math.round(i)));
}

const hardStep = (steps) => (steps.length > 1 ? (steps[0] + steps[1]) / 2 : steps[0] * 1.5);

export function newCardState(now = Date.now()) {
  return { state: 'new', stability: 0, difficulty: 0, due: now, lastReview: null, reps: 0, lapses: 0, step: 0 };
}

/** Devuelve una copia de la tarjeta programada según la calificación g (1–4). */
export function schedule(card, g, now = Date.now(), opts = {}) {
  const w = opts.w || DEFAULT_W;
  const retention = opts.retention || 0.9;
  const max = opts.maxInterval || 36500;
  const ivl = (s) => intervalDays(s, retention, max);
  const c = { ...card };
  c.reps = (c.reps || 0) + 1;

  if (c.state === 'new') {
    c.difficulty = initD(g, w);
    c.stability = w[g - 1];
    if (g === 1) { c.state = 'learning'; c.step = 0; c.due = now + LEARN_STEPS[0] * MIN; }
    else if (g === 2) { c.state = 'learning'; c.step = 0; c.due = now + hardStep(LEARN_STEPS) * MIN; }
    else if (g === 3 && LEARN_STEPS.length > 1) { c.state = 'learning'; c.step = 1; c.due = now + LEARN_STEPS[1] * MIN; }
    else { c.state = 'review'; c.step = 0; c.due = now + ivl(c.stability) * DAY; }
  } else if (c.state === 'learning' || c.state === 'relearning') {
    const steps = c.state === 'learning' ? LEARN_STEPS : RELEARN_STEPS;
    c.difficulty = nextD(c.difficulty || initD(3, w), g, w);
    c.stability = shortS(c.stability || w[2], g);
    const step = Math.min(c.step || 0, steps.length - 1);
    if (g === 1) { c.step = 0; c.due = now + steps[0] * MIN; }
    else if (g === 2) { c.step = step; c.due = now + (step === 0 ? hardStep(steps) : steps[step]) * MIN; }
    else if (g === 3 && step + 1 < steps.length) { c.step = step + 1; c.due = now + steps[c.step] * MIN; }
    else {
      c.state = 'review'; c.step = 0;
      let days = ivl(c.stability);
      if (g === 4) days = Math.max(days, ivl(shortS(c.stability, 3)) + 1);
      c.due = now + days * DAY;
    }
  } else {
    const elapsed = Math.max(0, (now - (c.lastReview || now)) / DAY);
    const r = retrievability(elapsed, c.stability);
    const d0 = c.difficulty;
    c.difficulty = nextD(d0, g, w);
    if (g === 1) {
      c.stability = forgetS(d0, c.stability, r, w);
      c.lapses = (c.lapses || 0) + 1;
      c.state = 'relearning'; c.step = 0;
      c.due = now + RELEARN_STEPS[0] * MIN;
    } else {
      const sH = recallS(d0, c.stability, r, 2, w);
      const sG = recallS(d0, c.stability, r, 3, w);
      const sE = recallS(d0, c.stability, r, 4, w);
      let iH = ivl(sH); let iG = ivl(sG); let iE = ivl(sE);
      iH = Math.min(iH, iG);
      iG = Math.max(iG, iH + 1);
      iE = Math.max(iE, iG + 1);
      const pick = { 2: [sH, iH], 3: [sG, iG], 4: [sE, iE] }[g];
      c.stability = pick[0];
      c.due = now + pick[1] * DAY;
    }
  }
  c.lastReview = now;
  return c;
}

/** Tiempo hasta el próximo repaso para cada botón. */
export function preview(card, now = Date.now(), opts = {}) {
  const out = {};
  for (const g of [1, 2, 3, 4]) {
    const n = schedule(card, g, now, opts);
    out[g] = { due: n.due, label: formatInterval(n.due - now) };
  }
  return out;
}

export function formatInterval(ms) {
  const min = ms / MIN;
  if (min < 60) return `${Math.max(1, Math.round(min))} min`;
  const hours = min / 60;
  if (hours < 24) return `${Math.round(hours)} h`;
  const days = Math.round(ms / DAY);
  if (days < 31) return days === 1 ? '1 día' : `${days} días`;
  if (days < 365) {
    const m = Math.round((days / 30) * 10) / 10;
    return `${String(m).replace('.', ',')} ${m === 1 ? 'mes' : 'meses'}`;
  }
  const y = Math.round((days / 365) * 10) / 10;
  return `${String(y).replace('.', ',')} ${y === 1 ? 'año' : 'años'}`;
}
