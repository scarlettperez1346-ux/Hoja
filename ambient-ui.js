// Selector de sonido ambiente (compartido por el estudio de tarjetas y el temporizador de bloques).
import { h, modal } from './ui.js';
import * as audio from './audio.js';
import * as store from './store.js';

export function ambientSettings() {
  return { kind: 'off', volume: 0.45, ...(store.state.settings.ambient || {}) };
}

/** onChange(kind) se llama cada vez que cambia la elección. play=false guarda la elección sin hacerla sonar. */
export function openAmbientPicker({ onChange, play = true } = {}) {
  audio.unlock();
  const cur = ambientSettings();
  const list = h('div', { class: 'amb-list' });
  const paint = () => {
    list.innerHTML = '';
    for (const a of audio.AMBIENTS) {
      list.append(h('button', {
        type: 'button', class: 'choice' + (cur.kind === a.id ? ' on' : ''),
        onclick: () => {
          cur.kind = a.id;
          if (play || a.id === 'off') audio.startAmbient(a.id, cur.volume);
          store.saveSettings({ ambient: { ...cur } });
          paint();
          if (onChange) onChange(a.id);
        },
      }, h('b', {}, a.label), a.desc ? h('small', {}, a.desc) : null));
    }
  };
  paint();
  const vol = h('input', {
    type: 'range', min: 0.05, max: 1, step: 0.05, value: cur.volume,
    oninput: (e) => { cur.volume = +e.target.value; audio.setAmbientVolume(cur.volume); },
    onchange: () => store.saveSettings({ ambient: { ...cur } }),
  });
  modal(h('div', { class: 'stack' }, list,
    h('label', { class: 'field' }, h('span', { class: 'label' }, 'Volumen del ambiente'), vol),
    h('p', { class: 'muted small', style: { margin: 0 } }, 'Suena mientras estudias. Si prefieres tu propia música (Spotify, YouTube), deja esto en Silencio.')),
  { title: 'Sonido ambiente' });
}
