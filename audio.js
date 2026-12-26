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

/** Roce de una hoja de papel al voltearse. */
export function paper() {
  if (!enabled) return;
  const c = ac(); if (!c) return;
  const t = c.currentTime + 0.005;
  const dur = 0.38;
  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c, 1);
  src.playbackRate.value = 0.9 + Math.random() * 0.2;
  const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 420;
  const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.9;
  bp.frequency.setValueAtTime(1100, t);
  bp.frequency.exponentialRampToValueAtTime(3800, t + 0.13);
  bp.frequency.exponentialRampToValueAtTime(1600, t + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.28, t + 0.035);
  g.gain.exponentialRampToValueAtTime(0.09, t + 0.12);
  g.gain.exponentialRampToValueAtTime(0.2, t + 0.19);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  // pequeño "aleteo" del papel
  const lfo = c.createOscillator(); lfo.frequency.value = 26 + Math.random() * 10;
  const lg = c.createGain(); lg.gain.value = 0.05;
  lfo.connect(lg); lg.connect(g.gain);
  // golpe suave al asentarse
  const thump = c.createOscillator(); thump.type = 'sine';
  thump.frequency.setValueAtTime(180, t + 0.22); thump.frequency.exponentialRampToValueAtTime(90, t + 0.34);
  const tg = c.createGain(); tg.gain.setValueAtTime(0.0001, t + 0.22);
  tg.gain.exponentialRampToValueAtTime(0.05, t + 0.235); tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
  thump.connect(tg); tg.connect(master);
  src.connect(hp); hp.connect(bp); bp.connect(g); g.connect(master);
  src.start(t, Math.random() * 0.5, dur); lfo.start(t); lfo.stop(t + dur); thump.start(t + 0.22); thump.stop(t + 0.37);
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
