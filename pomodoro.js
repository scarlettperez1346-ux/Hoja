// Temporizador Pomodoro discreto: enfoque, descanso corto y descanso largo.
import { h, icon, toast, modal, btn } from './ui.js';
import { state, saveSettings } from './store.js';
import * as audio from './audio.js';

const LABEL = { focus: 'Enfoque', short: 'Descanso corto', long: 'Descanso largo' };
const t = { phase: 'focus', remaining: null, running: false, endAt: 0, done: 0, timer: null };
const listeners = new Set();

const cfg = () => state.settings.pomodoro;
const lengthOf = (phase) => (cfg()[phase] || 1) * 60 * 1000;

function emit() { listeners.forEach((f) => f()); }

function tick() {
  if (!t.running) return;
  t.remaining = Math.max(0, t.endAt - Date.now());
  if (t.remaining <= 0) finish();
  emit();
}

function finish() {
  t.running = false;
  clearInterval(t.timer);
  const was = t.phase;
  if (was === 'focus') {
    t.done++;
    t.phase = t.done % (cfg().every || 4) === 0 ? 'long' : 'short';
  } else t.phase = 'focus';
  t.remaining = lengthOf(t.phase);
  audio.chime();
  document.querySelectorAll('.pomo').forEach((el) => { el.classList.remove('ring'); void el.offsetWidth; el.classList.add('ring'); });
  toast(was === 'focus' ? `🌿 Buen trabajo. Toca ${LABEL[t.phase].toLowerCase()}.` : '☀️ Descanso terminado. ¿Seguimos?', { ms: 5000 });
  if (cfg().autoStart) start();
  emit();
}

export function start() {
  if (t.remaining == null) t.remaining = lengthOf(t.phase);
  t.endAt = Date.now() + t.remaining;
  t.running = true;
  clearInterval(t.timer);
  t.timer = setInterval(tick, 500);
  emit();
}
export function pause() { tick(); t.running = false; clearInterval(t.timer); emit(); }
export function toggle() { audio.unlock(); t.running ? pause() : start(); }
export function reset() { pause(); t.remaining = lengthOf(t.phase); emit(); }
export function skip() { pause(); t.remaining = 0; t.running = true; finish(); }
export const isRunning = () => t.running;

function fmt(ms) {
  const s = Math.ceil(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/** Widget compacto con anillo de progreso. Devuelve { el, destroy }. */
export function widget({ compact = false } = {}) {
  const R = 15; const C = 2 * Math.PI * R;
  const ring = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  ring.setAttribute('viewBox', '0 0 36 36'); ring.setAttribute('class', 'pomo-ring');
  ring.innerHTML = `<circle cx="18" cy="18" r="${R}" class="track"/><circle cx="18" cy="18" r="${R}" class="bar" stroke-dasharray="${C}" stroke-dashoffset="0" transform="rotate(-90 18 18)"/>`;
  const time = h('span', { class: 'pomo-time' });
  const phase = h('span', { class: 'pomo-phase' });
  const playIc = h('span', { class: 'pomo-play' });
  const el = h('div', { class: 'pomo' + (compact ? ' compact' : ''), title: 'Pomodoro' },
    h('button', { class: 'pomo-main', type: 'button', 'aria-label': 'Iniciar o pausar pomodoro', onclick: toggle }, ring, playIc),
    h('div', { class: 'pomo-text', onclick: openSettings }, time, phase));
  const update = () => {
    const rem = t.remaining == null ? lengthOf(t.phase) : t.remaining;
    time.textContent = fmt(rem);
    phase.textContent = LABEL[t.phase];
    el.dataset.phase = t.phase;
    el.classList.toggle('running', t.running);
    ring.querySelector('.bar').setAttribute('stroke-dashoffset', String(C * (1 - rem / lengthOf(t.phase))));
    playIc.innerHTML = '';
    playIc.append(icon(t.running ? 'pause' : 'play', 14));
  };
  listeners.add(update);
  update();
  return { el, destroy: () => listeners.delete(update) };
}

export function openSettings() {
  const p = { ...cfg() };
  const num = (key, label, min, max) => h('label', { class: 'field' }, h('span', { class: 'label' }, label),
    h('input', { class: 'input', type: 'number', min, max, value: p[key], oninput: (e) => { p[key] = Math.min(max, Math.max(min, +e.target.value || min)); } }));
  const body = h('div', { class: 'stack' },
    h('div', { class: 'pomo-big' }, widget().el),
    h('div', { class: 'row gap wrap' },
      btn('Reiniciar', { icon: 'refresh', cls: 'ghost', onClick: reset }),
      btn('Saltar fase', { icon: 'skip', cls: 'ghost', onClick: skip })),
    h('div', { class: 'grid3' },
      num('focus', 'Enfoque (min)', 1, 180), num('short', 'Descanso corto', 1, 60), num('long', 'Descanso largo', 1, 90)),
    h('div', { class: 'grid3' }, num('every', 'Largo cada… enfoques', 2, 12),
      h('label', { class: 'field check' }, h('input', { type: 'checkbox', checked: p.autoStart, onchange: (e) => { p.autoStart = e.target.checked; } }), h('span', {}, 'Encadenar fases automáticamente'))),
    h('div', { class: 'row end' }, btn('Guardar', {
      cls: 'primary', onClick: async () => {
        await saveSettings({ pomodoro: p });
        if (!t.running) t.remaining = lengthOf(t.phase);
        emit(); close(); toast('Pomodoro actualizado');
      },
    })));
  const close = modal(body, { title: 'Pomodoro' });
}
