// Pantalla «Personalizar»: todo lo que cambia el aspecto de Hojas, con vista previa en vivo.
import { h, icon, btn, toast } from './ui.js';
import * as store from './store.js';
import { state } from './store.js';
import { KOI, AGUAS, retratoKoi } from './estanque.js';
import { SUBJECTS, SEGMENTS } from './horario-base.js';
import * as ap from './apariencia.js';

const PESTANAS = [['tema', 'Tema', 'palette'], ['koi', 'Estanque', 'koi'], ['iconos', 'Íconos', 'sparkle'], ['lectura', 'Lectura', 'eye']];
let pestana = 'tema';

export function verPersonalizar(root, params) {
  if (params.get('p') && PESTANAS.some((x) => x[0] === params.get('p'))) pestana = params.get('p');
  const cuerpo = h('div', { class: 'pz-body' }), tabs = h('div', { class: 'tabs pz-tabs', role: 'tablist' });
  const chip = h('span', { class: 'pond-chip' });
  const caja = h('section', { class: 'pz-pond pond-frame' }, chip);
  root.append(h('div', { class: 'page pz' }, h('div', { class: 'ruta-top' }, h('h1', {}, 'Personalizar')), caja, tabs, cuerpo));
  const opciones = (obj, actual, alElegir) => h('div', { class: 'filter-chips' }, Object.entries(obj).map(([k, t]) => h('button', { type: 'button', class: 'fchip big' + (k === actual ? ' on' : ''), 'aria-pressed': String(k === actual), onclick: () => alElegir(k) }, t)));
  const campo = (t, ...k) => h('div', { class: 'field pz-field' }, h('span', { class: 'label' }, t), k);
  const interruptor = (t, on, fn, sub) => h('label', { class: 'field check' }, h('input', { type: 'checkbox', checked: on, onchange: (e) => fn(e.target.checked) }), h('span', {}, t, sub ? h('small', { class: 'muted', style: { display: 'block' } }, sub) : null));
  const set = (p) => ap.saveLook(p);
  const temaBtn = (t, on, fn) => h('button', { type: 'button', class: 'tema-card' + (on ? ' on' : ''), 'data-theme': t.id, 'aria-pressed': String(on), onclick: fn },
    h('span', { class: 'tema-prev' }, h('i', { class: 'a' }), h('i', { class: 'b' }), h('i', { class: 'c' }), h('span', { class: 'tema-agua', style: { background: `linear-gradient(135deg, ${AGUAS[t.agua].c1}, ${AGUAS[t.agua].c2})` } }, icon('koi', 24))), h('b', {}, t.name), h('small', {}, t.desc));

  const VISTAS = {
    tema: (l) => [
      h('div', { class: 'tema-grid' }, ap.THEMES.map((t) => temaBtn(t, state.settings.theme === t.id, () => store.saveSettings({ theme: t.id })))),
      h('div', { class: 'panel stack' }, h('h2', {}, 'Hojas de las esquinas'), opciones(ap.FOLLAJES, l.follaje, (k) => set({ follaje: k }))),
      h('div', { class: 'panel stack' }, h('h2', {}, 'Tus tarjetas'), campo('Papel', h('div', { class: 'papel-grid' }, Object.entries(ap.PAPELES).map(([k, t]) => h('button', { type: 'button', class: 'papel' + (l.papel === k ? ' on' : ''), 'aria-pressed': String(l.papel === k), onclick: () => set({ papel: k }) }, h('span', { class: 'papel-m p-' + k }, 'Aa'), h('small', {}, t))))),
        interruptor('Mostrar el ícono de la carpeta en la esquina', l.iconoTarjeta, (v) => set({ iconoTarjeta: v })),
        campo('Fondo mientras estudias', opciones({ liso: 'Liso', hojas: 'Con hojas', estanque: 'Estanque tenue' }, l.fondoEstudio, (k) => set({ fondoEstudio: k })), h('small', { class: 'muted' }, 'Liso es lo que menos distrae y menos cansa.'))),
      h('div', { class: 'panel stack' }, h('h2', {}, 'Tus carpetas'), campo('Color de la barra', opciones(ap.BARRAS, l.barra, (k) => set({ barra: k }))), h('small', { class: 'muted' }, 'El color de cada carpeta se cambia en la pestaña Íconos, o con los tres puntos de la carpeta.')),
      h('div', { class: 'panel stack' }, h('h2', {}, 'Tu saludo'), h('label', { class: 'field' }, h('span', { class: 'label' }, '¿Cómo quieres que te salude?'), h('input', { class: 'input', maxlength: 24, placeholder: 'Tu nombre o apodo', value: l.nombre, onchange: (e) => set({ nombre: e.target.value.trim() }) })),
        interruptor('Mostrar una frase cada día', l.frases, (v) => set({ frases: v }))),
    ],
    koi: (l) => {
      const n = ap.diasEstudiados(), en = ap.koiEnAgua(), prox = ap.proximoKoi(n);
      return [
        h('div', { class: 'panel stack' }, h('div', { class: 'panel-head', style: { margin: 0 } }, h('h2', {}, `Tus koi (${ap.desbloqueados(n).length} de ${KOI.length})`), l.koi ? btn('Elegir solo los últimos', { cls: 'ghost sm', onClick: () => set({ koi: null }) }) : null),
          h('p', { class: 'muted', style: { margin: 0 } }, `Cada día que estudias acerca un koi nuevo. Llevas ${n} ${n === 1 ? 'día' : 'días'}. ${prox ? `El próximo llega con ${prox.dias}.` : 'Ya están todos contigo.'} Nunca se van, aunque descanses. Toca uno para ponerlo o sacarlo del agua, hasta ${ap.MAX_KOI} a la vez.`),
          h('div', { class: 'koi-grid' }, KOI.map((k) => {
            const ok = k.dias <= n, on = en.includes(k.id);
            return h('div', { class: 'koi-card' + (ok ? '' : ' cerrado') + (on ? ' on' : '') },
              h('button', { type: 'button', class: 'koi-foto', disabled: !ok, 'aria-pressed': String(on), 'aria-label': ok ? `${ap.nombreKoi(k.id)}, ${on ? 'en el agua' : 'fuera del agua'}` : `Koi por descubrir, llega con ${k.dias} días`, onclick: () => {
                if (on && en.length === 1) { toast('Deja al menos un koi en el agua'); return; } if (!on && en.length >= ap.MAX_KOI) { toast(`Caben ${ap.MAX_KOI} a la vez. Saca uno primero.`); return; }
                set({ koi: on ? en.filter((x) => x !== k.id) : [...en, k.id] });
              } }, retratoKoi(k.id, 132, 70), ok ? (on ? h('span', { class: 'koi-ok' }, icon('check', 14)) : null) : h('span', { class: 'koi-lock' }, icon('lock', 16), `${k.dias} días`)),
              ok ? h('input', { class: 'koi-nom', value: ap.nombreKoi(k.id), maxlength: 16, 'aria-label': 'Nombre de ' + k.tipo, onchange: (e) => { const v = e.target.value.trim(); set({ nombres: { ...ap.look().nombres, [k.id]: v } }); } }) : h('b', { class: 'koi-nom' }, 'Por descubrir'),
              h('small', {}, ok ? h('b', {}, k.tipo + '. ') : null, ok ? k.desc : `Te faltan ${k.dias - n} ${k.dias - n === 1 ? 'día' : 'días'} de estudio.`));
          }))),
        h('div', { class: 'panel stack' }, h('h2', {}, 'El agua'),
          interruptor('Mostrar el estanque en el inicio', l.estanque, (v) => set({ estanque: v })),
          campo('Color', h('div', { class: 'agua-grid' }, [['auto', { nombre: 'Según el tema', ...AGUAS[ap.temaActual().agua], nombre2: 1 }], ...Object.entries(AGUAS)].map(([k, a]) => h('button', { type: 'button', class: 'agua-op' + (l.agua === k ? ' on' : ''), 'aria-pressed': String(l.agua === k), onclick: () => set({ agua: k }) }, h('i', { style: { background: `linear-gradient(135deg, ${a.c1}, ${a.c2})` } }), k === 'auto' ? 'Según el tema' : a.nombre)))),
          campo('Movimiento', opciones(ap.RITMOS, l.ritmo, (k) => set({ ritmo: k }))),
          campo('Lo que flota', opciones(ap.DECOR, l.decor, (k) => set({ decor: k }))),
          interruptor('Estanque dentro del reloj de los bloques', l.enReloj, (v) => set({ enReloj: v }), 'Las flores se abren a medida que avanza el bloque.')),
      ];
    },
    iconos: (l) => {
      const fila = (ic, color, nombre, sub, fn) => h('button', { type: 'button', class: 'ico-fila', onclick: fn }, h('span', { class: `f-ic c-${color}` }, icon(ic, 22)), h('span', { class: 'grow' }, h('b', {}, nombre), sub ? h('small', {}, sub) : null), icon('edit', 16));
      const carpetas = store.liveFolders().sort((a, b) => store.folderPath(a.id).map((x) => x.name).join('/').localeCompare(store.folderPath(b.id).map((x) => x.name).join('/'), 'es')); const tags = store.allTags();
      const grupo = (t, d, k, vacio) => h('div', { class: 'panel stack' }, h('div', {}, h('h2', {}, t), h('p', { class: 'muted small', style: { margin: '2px 0 0' } }, d)), k.length ? h('div', { class: 'ico-lista' }, k) : h('p', { class: 'muted', style: { margin: 0 } }, vacio));
      return [
        grupo('Logo de Hojas', 'El que ves arriba a la izquierda.', [fila(l.marca, 'marca', 'Logo', 'Toca para cambiarlo', () => ap.dialogoIcono({ titulo: 'Logo', valor: l.marca, color: 'marca', conColor: false, alGuardar: ({ icon: i }) => set({ marca: i }), alQuitar: () => set({ marca: 'leaf' }) }))]),
        grupo('Materias', 'Se usan en el horario, en Mi ruta y en el temporizador.', SUBJECTS.map((s) => fila(s.icon, s.color, s.label, null, () => ap.dialogoIcono({ titulo: s.label, valor: s.icon, color: s.color, alGuardar: (x) => set({ mat: { ...ap.look().mat, [s.id]: x } }), alQuitar: () => { const m = { ...ap.look().mat }; delete m[s.id]; set({ mat: m }); } })))),
        grupo('Carpetas', 'Tus carpetas y subcarpetas.', carpetas.map((f) => fila(f.icon || 'leaf', f.color || 'sage', f.name, store.folderPath(f.id).slice(0, -1).map((x) => x.name).join(' / '), () => ap.dialogoIcono({ titulo: f.name, valor: f.icon || 'leaf', color: f.color || 'sage', alGuardar: (x) => store.saveFolder({ ...store.state.folders.get(f.id), ...x }) }))), 'Cuando crees carpetas, aparecerán aquí.'),
        grupo('Etiquetas', 'El ícono reemplaza al # en las tarjetas y filtros.', tags.map(([t, c]) => { const x = l.tags[t] || {}; return fila(x.icon || 'tag', x.color || 'stone', t, `${c} ${c === 1 ? 'nota' : 'notas'}`, () => ap.dialogoIcono({ titulo: '#' + t, valor: x.icon || 'tag', color: x.color || 'sage', alGuardar: (y) => set({ tags: { ...ap.look().tags, [t]: y } }), alQuitar: () => { const m = { ...ap.look().tags }; delete m[t]; set({ tags: m }); } })); }), 'Cuando uses etiquetas en tus tarjetas, aparecerán aquí.'),
        grupo('Momentos del bloque', 'Teoría, ejercitación, descanso y los demás.', Object.entries(SEGMENTS).map(([k, s]) => fila(s.icon, 'marca', s.label, null, () => ap.dialogoIcono({ titulo: s.label, valor: s.icon, color: 'marca', conColor: false, alGuardar: ({ icon: i }) => set({ segs: { ...ap.look().segs, [k]: i } }), alQuitar: () => { const m = { ...ap.look().segs }; delete m[k]; set({ segs: m }); } })))),
      ];
    },
    lectura: (l) => [
      h('div', { class: 'panel stack' }, h('h2', {}, 'Letra'),
        h('div', { class: 'letra-grid' }, Object.entries(ap.LETRAS).map(([k, t]) => h('button', { type: 'button', class: `papel letra l-${k}${l.letra === k ? ' on' : ''}`, 'aria-pressed': String(l.letra === k), onclick: () => set({ letra: k }) }, h('span', {}, 'La fotosíntesis'), h('small', {}, t)))),
        campo('Tamaño', opciones({ 't0.94': 'Chica', t1: 'Normal', 't1.1': 'Grande', 't1.2': 'Muy grande' }, 't' + l.tam, (k) => set({ tam: +k.slice(1) })))),
      h('div', { class: 'panel stack' }, h('h2', {}, 'Descanso para la vista'),
        campo('Luz cálida', opciones({ no: 'Apagada', noche: 'Desde las 20:00', siempre: 'Siempre' }, l.calido, (k) => set({ calido: k })), h('small', { class: 'muted' }, 'Tiñe la pantalla de un tono ámbar, más suave de noche.')),
        l.calido !== 'no' ? h('label', { class: 'field' }, h('span', { class: 'label' }, 'Intensidad'), h('input', { type: 'range', min: .08, max: .4, step: .04, value: l.calidoN, oninput: (e) => { const c = document.getElementById('luz-calida'); if (c) c.style.opacity = e.target.value; }, onchange: (e) => set({ calidoN: +e.target.value }) })) : null,
        interruptor('Tema oscuro automático de noche', l.nocheAuto, (v) => set({ nocheAuto: v }), 'Desde las 20:00 hasta las 7:00.'),
        l.nocheAuto ? h('div', { class: 'tema-grid dos' }, ap.THEMES.filter((t) => t.dark).map((t) => temaBtn(t, l.temaNoche === t.id, () => set({ temaNoche: t.id })))) : null,
        campo('Movimiento del estanque', opciones(ap.RITMOS, l.ritmo, (k) => set({ ritmo: k })))),
      h('p', { class: 'muted small' }, 'Cada 20 o 30 minutos mira lejos un momento y parpadea. Eso descansa más que cualquier color de pantalla.'),
    ],
  };
  const pinta = () => {
    const l = ap.look(), y = scrollY, foco = document.activeElement;
    if (foco && cuerpo.contains(foco) && foco.matches('input:not([type=checkbox]):not([type=range])')) return; // no interrumpe mientras escribe
    tabs.innerHTML = ''; PESTANAS.forEach(([k, t, ic]) => tabs.append(h('button', { type: 'button', role: 'tab', 'aria-selected': String(k === pestana), class: k === pestana ? 'on' : '', onclick: () => { pestana = k; pinta(); } }, icon(ic, 18), h('span', {}, t))));
    chip.innerHTML = ''; chip.append(icon('koi', 16), ` ${ap.koiEnAgua().map(ap.nombreKoi).join(', ')}`);
    cuerpo.replaceChildren(...VISTAS[pestana](l).filter(Boolean)); scrollTo(0, y);
  };
  ap.ponerEstanque(caja, 'vista'); pinta(); ap.marcarKoiVistos();
  const off = store.subscribe(pinta);
  return () => off();
}
