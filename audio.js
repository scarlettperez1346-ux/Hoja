// Sonidos sintetizados con Web Audio API (sin archivos): hoja de papel, campana zen y aviso suave.
let ctx = null;
let master = null;
let enabled = true;
let volume = 0.6;

export function configure(on, vol) {
  enabled = on;
  volume = vol;
  if (master) master.gain.value = volume;
}

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = volume;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp);
    comp.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

/** Llamar en el primer toque/tecla: los navegadores exigen un gesto para activar el audio. */
export function unlock() { if (enabled) ac(); }

let noiseCache = null;
function noiseBuffer(c, seconds) {
  if (noiseCache && noiseCache.duration >= seconds) return noiseCache;
  const len = Math.floor(c.sampleRate * seconds);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  let b0 = 0; let b1 = 0; let b2 = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    b0 = 0.99765 * b0 + w * 0.099046;
    b1 = 0.963 * b1 + w * 0.2965164;
    b2 = 0.57 * b2 + w * 1.0526913;
    d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.2;
  }
  noiseCache = buf;
  return buf;
}

/** Hoja de papel que se da vuelta: un susurro de aire suave y un leve roce del borde. */
export function paperVoice(c, out, t) {
  const v = 0.85 + Math.random() * 0.3; // cada vuelta suena un poquito distinta
  // 1) susurro de aire: ruido suave filtrado que sube y baja, como la hoja pasando
  const air = c.createBufferSource();
  air.buffer = noiseBuffer(c, 1);
  const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1200;
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7000;
  const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.5;
  bp.frequency.setValueAtTime(2400 * v, t);
  bp.frequency.exponentialRampToValueAtTime(5200 * v, t + 0.11);
  bp.frequency.exponentialRampToValueAtTime(2800 * v, t + 0.28);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.11, t + 0.05);
  g.gain.linearRampToValueAtTime(0.07, t + 0.13);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
  air.connect(hp); hp.connect(bp); bp.connect(lp); lp.connect(g); g.connect(out);
  air.start(t, Math.random() * 0.6, 0.32);
  // 2) roce del borde del papel: un toque fino y muy corto al final
  const edge = c.createBufferSource();
  edge.buffer = noiseBuffer(c, 1);
  const ehp = c.createBiquadFilter(); ehp.type = 'highpass'; ehp.frequency.value = 3500;
  const eg = c.createGain();
  const te = t + 0.2;
  eg.gain.setValueAtTime(0.0001, te);
  eg.gain.linearRampToValueAtTime(0.035, te + 0.008);
  eg.gain.exponentialRampToValueAtTime(0.0001, te + 0.06);
  edge.connect(ehp); ehp.connect(eg); eg.connect(out);
  edge.start(te, Math.random() * 0.6, 0.07);
}

export function paper() {
  if (!enabled) return;
  const c = ac(); if (!c) return;
  paperVoice(c, master, c.currentTime + 0.005);
}

/** Campana zen (parciales inarmónicos con decaimiento largo). */
export function bell(base = 392) {
  if (!enabled) return;
  const c = ac(); if (!c) return;
  const t = c.currentTime + 0.01;
  const partials = [[1, 0.22, 5.5], [2.01, 0.08, 4], [2.76, 0.1, 3.2], [5.4, 0.04, 1.8], [8.93, 0.02, 1.1]];
  for (const [ratio, amp, decay] of partials) {
    const o = c.createOscillator(); o.type = 'sine';
    o.frequency.value = base * ratio;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(amp, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + decay + 0.05);
  }
}

/** Aviso suave de dos notas (pomodoro). */
export function chime() {
  if (!enabled) return;
  const c = ac(); if (!c) return;
  const t = c.currentTime + 0.01;
  [[523.25, 0], [659.25, 0.28], [783.99, 0.56]].forEach(([f, dt]) => {
    const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t + dt);
    g.gain.exponentialRampToValueAtTime(0.12, t + dt + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dt + 1.4);
    o.connect(g); g.connect(master); o.start(t + dt); o.stop(t + dt + 1.5);
  });
}

/** Toque muy suave al calificar. */
export function soft(rating = 3) {
  if (!enabled) return;
  const c = ac(); if (!c) return;
  const t = c.currentTime + 0.005;
  const f = { 1: 330, 2: 392, 3: 494, 4: 587 }[rating] || 440;
  const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.4);
}

// ─────────────────────────────────────────────────────────────
//  Sonido ambiente para estudiar (todo sintetizado, sin archivos)
// ─────────────────────────────────────────────────────────────
export const AMBIENTS = [
  { id: 'off', label: 'Silencio' },
  { id: 'brown', label: 'Ruido marrón', desc: 'Grave y envolvente, el clásico para concentrarse' },
  { id: 'pink', label: 'Ruido blanco suave', desc: 'Parejo y tenue, tapa ruidos de la casa' },
  { id: 'rain', label: 'Lluvia', desc: 'Lluvia tranquila con gotas suaves' },
  { id: 'bach', label: 'Bach · Preludio en Do', desc: 'Piano clásico (BWV 846), en bucle' },
  { id: 'piano', label: 'Piano ambiental', desc: 'Notas lentas y espaciadas, sin melodía que distraiga' },
];

let amb = null;

function loopingNoise(c, kind, seconds = 8) {
  const sr = c.sampleRate; const len = Math.floor(sr * seconds); const fade = Math.floor(sr * 0.5);
  const buf = c.createBuffer(1, len, sr);
  const d = buf.getChannelData(0);
  let last = 0; let b0 = 0; let b1 = 0; let b2 = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    if (kind === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
    else { b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913; d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.11; }
  }
  // fundido interno para que el bucle no haga "clic"
  for (let i = 0; i < fade; i++) { const k = i / fade; d[len - fade + i] = d[len - fade + i] * (1 - k) + d[i] * k; }
  const src = c.createBufferSource();
  src.buffer = buf; src.loop = true; src.loopStart = fade / sr; src.loopEnd = len / sr;
  return src;
}

const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
const NOTE = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
const n = (s) => { const m = /^([A-G][b#]?)(\d)$/.exec(s); return 12 * (+m[2] + 1) + NOTE[m[1]]; };

/** Nota de piano suave (parciales con decaimiento natural). */
export function pianoNote(c, out, t, note, vel = 0.5, len = 3) {
  const f = midi(note);
  const decay = Math.max(1.2, len * (1.4 - (note - 48) / 60));
  for (const [ratio, amp, dk] of [[1, 1, 1], [2, 0.35, 0.6], [3, 0.12, 0.4], [4.01, 0.05, 0.25]]) {
    const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f * ratio;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.15 * vel * amp, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay * dk + 0.1);
    o.connect(g); g.connect(out);
    o.start(t); o.stop(t + decay * dk + 0.2);
  }
}

// Preludio en Do mayor, BWV 846 (J. S. Bach, dominio público): compases 1–19, con su cadencia final.
const BACH = [
  'C4 E4 G4 C5 E5', 'C4 D4 A4 D5 F5', 'B3 D4 G4 D5 F5', 'C4 E4 G4 C5 E5', 'C4 E4 A4 E5 A5',
  'C4 D4 F#4 A4 D5', 'B3 D4 G4 D5 G5', 'B3 C4 E4 G4 C5', 'A3 C4 E4 G4 C5', 'D3 A3 D4 F#4 C5',
  'G3 B3 D4 G4 B4', 'G3 Bb3 E4 G4 C#5', 'F3 A3 D4 A4 D5', 'F3 Ab3 D4 F4 B4', 'E3 G3 C4 G4 C5',
  'E3 F3 A3 C4 F4', 'D3 F3 A3 C4 F4', 'G2 D3 G3 B3 F4', 'C3 E3 G3 C4 E4',
].map((bar) => bar.split(' ').map(n));

/** Programa los eventos de una pieza generativa; devuelve el próximo tiempo libre. */
function scheduleMusic(state, c, out, until) {
  if (state.kind === 'bach') {
    const step = 0.27; // semicorchea (pulso tranquilo)
    while (state.next < until) {
      const bar = BACH[state.bar % BACH.length];
      const i = state.idx;
      const pattern = [0, 1, 2, 3, 4, 2, 3, 4];
      const k = pattern[i % 8];
      const vel = k === 0 ? 0.65 : k === 1 ? 0.5 : 0.38 + Math.random() * 0.06;
      const len = k <= 1 ? 4.5 : 2.2;
      pianoNote(c, out, state.next, bar[k], vel, len);
      state.next += step * (1 + (Math.random() - 0.5) * 0.04);
      state.idx++;
      if (state.idx >= 16) {
        state.idx = 0; state.bar++;
        if (state.bar % BACH.length === 0) state.next += 2.5; // respiro antes de repetir
      }
    }
  } else {
    const scale = ['C4', 'D4', 'E4', 'G4', 'A4', 'C5', 'D5', 'E5', 'G5'].map(n);
    const bass = ['C3', 'A2', 'F2', 'G2'].map(n);
    while (state.next < until) {
      if (state.idx % 4 === 0) pianoNote(c, out, state.next, bass[(state.idx / 4) % bass.length], 0.35, 6);
      const note = scale[Math.floor(Math.random() * scale.length)];
      pianoNote(c, out, state.next + 0.05, note, 0.28 + Math.random() * 0.12, 4);
      if (Math.random() < 0.3) pianoNote(c, out, state.next + 0.4, scale[Math.floor(Math.random() * scale.length)], 0.22, 4);
      state.next += 1.6 + Math.random() * 1.8;
      state.idx++;
    }
  }
}

/** Reverb sencilla (eco suave) para el piano. */
function roomFx(c, out) {
  const input = c.createGain();
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200;
  const dry = c.createGain(); dry.gain.value = 0.85;
  const d1 = c.createDelay(1); d1.delayTime.value = 0.31;
  const d2 = c.createDelay(1); d2.delayTime.value = 0.47;
  const fb = c.createGain(); fb.gain.value = 0.32;
  const wet = c.createGain(); wet.gain.value = 0.28;
  const dlp = c.createBiquadFilter(); dlp.type = 'lowpass'; dlp.frequency.value = 1800;
  input.connect(lp); lp.connect(dry); dry.connect(out);
  lp.connect(d1); d1.connect(d2); d2.connect(dlp); dlp.connect(fb); fb.connect(d1); dlp.connect(wet); wet.connect(out);
  return input;
}

function buildAmbient(c, out, kind) {
  const stops = [];
  if (kind === 'brown' || kind === 'pink') {
    const src = loopingNoise(c, kind);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = kind === 'brown' ? 900 : 6000;
    const g = c.createGain(); g.gain.value = kind === 'brown' ? 0.55 : 0.35;
    src.connect(lp); lp.connect(g); g.connect(out); src.start();
    stops.push(() => src.stop());
  } else if (kind === 'rain') {
    const src = loopingNoise(c, 'pink');
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 500;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7500;
    const g = c.createGain(); g.gain.value = 0.32;
    const lfo = c.createOscillator(); lfo.frequency.value = 0.07;
    const lg = c.createGain(); lg.gain.value = 0.06;
    lfo.connect(lg); lg.connect(g.gain);
    src.connect(hp); hp.connect(lp); lp.connect(g); g.connect(out); src.start(); lfo.start();
    // gotas sueltas
    const drops = setInterval(() => {
      const t0 = c.currentTime;
      for (let i = 0; i < 4; i++) {
        if (Math.random() < 0.55) continue;
        const t = t0 + Math.random() * 0.25;
        const o = c.createOscillator(); o.type = 'sine';
        o.frequency.setValueAtTime(1800 + Math.random() * 2600, t);
        o.frequency.exponentialRampToValueAtTime(700 + Math.random() * 600, t + 0.05);
        const dg = c.createGain();
        dg.gain.setValueAtTime(0.0001, t); dg.gain.exponentialRampToValueAtTime(0.012 + Math.random() * 0.012, t + 0.003);
        dg.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
        o.connect(dg); dg.connect(out); o.start(t); o.stop(t + 0.08);
      }
    }, 250);
    stops.push(() => { src.stop(); lfo.stop(); clearInterval(drops); });
  } else if (kind === 'bach' || kind === 'piano') {
    const fx = roomFx(c, out);
    const st = { kind, next: c.currentTime + 0.3, idx: 0, bar: 0 };
    const tick = () => scheduleMusic(st, c, fx, c.currentTime + 2);
    tick();
    const timer = setInterval(tick, 300);
    stops.push(() => clearInterval(timer));
  }
  return stops;
}

export function ambientKind() { return amb ? amb.kind : 'off'; }

export function startAmbient(kind, volume = 0.5) {
  stopAmbient();
  if (!kind || kind === 'off') return;
  const c = ac(); if (!c) return;
  const g = c.createGain();
  g.gain.setValueAtTime(0, c.currentTime);
  g.gain.setTargetAtTime(volume, c.currentTime, 0.8); // entra despacio
  g.connect(c.destination);
  amb = { kind, gain: g, stops: buildAmbient(c, g, kind) };
}

export function setAmbientVolume(volume) {
  if (amb && ctx) amb.gain.gain.setTargetAtTime(volume, ctx.currentTime, 0.2);
}

export function stopAmbient() {
  if (!amb || !ctx) { amb = null; return; }
  const a = amb; amb = null;
  a.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.35); // sale despacio
  setTimeout(() => { a.stops.forEach((f) => { try { f(); } catch { /* ya detenido */ } }); a.gain.disconnect(); }, 1800);
}

/** Para escuchar una muestra sin tiempo real (pruebas / vista previa). */
export function renderAmbientInto(c, out, kind, seconds) {
  if (kind === 'bach' || kind === 'piano') {
    const fx = roomFx(c, out);
    scheduleMusic({ kind, next: 0.3, idx: 0, bar: 0 }, c, fx, seconds - 1);
  } else {
    buildAmbient(c, out, kind);
  }
}
