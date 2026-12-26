// Sesión de estudio: repetición espaciada (FSRS) o repaso libre, con volteo 3D, gestos y atajos.
import { h, icon, btn, iconBtn, toast, modal } from './ui.js';
import * as store from './store.js';
import { schedule, preview } from './fsrs.js';
import { renderFace, hydrate } from './render.js';
import * as audio from './audio.js';
import * as pomo from './pomodoro.js';
import { stats, encouragement } from './heatmap.js';

const RATINGS = [
  { g: 1, label: 'Otra vez', key: '1', cls: 'again' },
  { g: 2, label: 'Difícil', key: '2', cls: 'hard' },
  { g: 3, label: 'Bien', key: '3', cls: 'good' },
  { g: 4, label: 'Fácil', key: '4', cls: 'easy' },
];
const LEARN_AHEAD = 20 * 60 * 1000;

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

const schedOpts = () => ({ retention: store.state.settings.retention, maxInterval: store.state.settings.maxInterval });

export function startStudy(root, folderId, mode = 'fsrs', filter = null) {
  const ids = folderId ? store.subtreeIds(folderId) : null;
  const inScope = (c) => !c.deleted && (!ids || ids.has(c.folderId)) && store.noteMatches(store.state.notes.get(c.noteId), filter);
  const filterLabel = filter?.starred ? '★ Críticas' : filter?.tag ? '#' + filter.tag : '';
  const folder = folderId ? store.state.folders.get(folderId) : null;
  const title = folder ? folder.name : 'Todas las carpetas';
  const free = mode === 'free';

  // ───── colas ─────
  const q = { review: [], fresh: [], learning: new Set(), free: [], shownReviews: 0 };
  const startedAt = Date.now();
  const done = { count: 0, again: 0 };
  if (free) {
    q.free = shuffle(store.liveCards().filter(inScope).map((c) => c.id));
  } else {
    const eod = store.endOfToday();
    const all = store.liveCards().filter(inScope);
    q.review = all.filter((c) => c.state === 'review' && c.due <= eod).sort((a, b) => a.due - b.due).map((c) => c.id);
    for (const c of all) if ((c.state === 'learning' || c.state === 'relearning') && c.due <= eod) q.learning.add(c.id);
    q.fresh = store.pickNewCards(inScope).map((c) => c.id); // una por nota: las hermanas esperan a mañana
  }
  const total0 = free ? q.free.length : q.review.length + q.fresh.length + q.learning.size;

  function pickNext() {
    if (free) return q.free[0] || null;
    const now = Date.now();
    const learnDue = [...q.learning].map((id) => store.state.cards.get(id)).filter((c) => c && !c.deleted && c.due <= now).sort((a, b) => a.due - b.due);
    if (learnDue.length) return learnDue[0].id;
    const takeNew = q.fresh.length && (!q.review.length || q.shownReviews % 4 === 3);
    if (takeNew) return q.fresh[0];
    if (q.review.length) return q.review[0];
    if (q.fresh.length) return q.fresh[0];
    const soon = [...q.learning].map((id) => store.state.cards.get(id)).filter((c) => c && !c.deleted && c.due <= now + LEARN_AHEAD).sort((a, b) => a.due - b.due);
    return soon.length ? soon[0].id : null;
  }

  // ───── interfaz ─────
  const pomoW = pomo.widget({ compact: true });
  const soundBtn = iconBtn(store.state.settings.sound ? 'sound' : 'mute', 'Sonido', async () => {
    await store.saveSettings({ sound: !store.state.settings.sound });
    audio.configure(store.state.settings.sound, store.state.settings.volume);
    soundBtn.innerHTML = ''; soundBtn.append(icon(store.state.settings.sound ? 'sound' : 'mute', 20));
  });
  const ambBtn = iconBtn('headphones', 'Sonido ambiente para estudiar', () => openAmbient(), 'amb-btn');
  const paintAmb = () => ambBtn.classList.toggle('on', audio.ambientKind() !== 'off');
  const amb0 = { kind: 'off', volume: 0.45, ...(store.state.settings.ambient || {}) };
  if (amb0.kind !== 'off' && audio.ambientKind() !== amb0.kind) audio.startAmbient(amb0.kind, amb0.volume);
  paintAmb();
  function openAmbient() {
    audio.unlock();
    const cur = { kind: 'off', volume: 0.45, ...(store.state.settings.ambient || {}) };
    const list = h('div', { class: 'amb-list' });
    const paint = () => {
      list.innerHTML = '';
      for (const a of audio.AMBIENTS) {
        list.append(h('button', { type: 'button', class: 'choice' + (cur.kind === a.id ? ' on' : ''), onclick: () => {
          cur.kind = a.id; audio.startAmbient(a.id, cur.volume); store.saveSettings({ ambient: { ...cur } }); paint(); paintAmb();
        } }, h('b', {}, a.label), a.desc ? h('small', {}, a.desc) : null));
      }
    };
    paint();
    const vol = h('input', { type: 'range', min: 0.05, max: 1, step: 0.05, value: cur.volume,
      oninput: (e) => { cur.volume = +e.target.value; audio.setAmbientVolume(cur.volume); },
      onchange: () => store.saveSettings({ ambient: { ...cur } }) });
    modal(h('div', { class: 'stack' }, list, h('label', { class: 'field' }, h('span', { class: 'label' }, 'Volumen del ambiente'), vol),
      h('p', { class: 'muted small', style: { margin: 0 } }, 'Suena solo mientras estudias. Para tu música (Spotify, YouTube), deja esto en Silencio.')), { title: 'Sonido ambiente' });
  }
  const starBtn = iconBtn('star', 'Marcar como crítica / frecuente (S)', () => toggleStar(), 'star-btn');
  starBtn.disabled = true;
  const undoBtn = iconBtn('undo', 'Deshacer última calificación (Z)', () => undo());
  undoBtn.disabled = true;
  const progress = h('div', { class: 'study-progress' });
  const progressBar = h('div', { class: 'study-bar' }, h('i'));
  const stage = h('div', { class: 'card-stage' });
  const answerBar = h('div', { class: 'answer-bar' });
  const hint = h('p', { class: 'study-hint' });

  const page = h('div', { class: 'page study' + (free ? ' free' : '') },
    h('header', { class: 'bar study-top' },
      iconBtn('back', 'Salir', () => { location.hash = folderId ? '#/folder/' + folderId : '#/'; }),
      h('div', { class: 'bar-title' }, h('span', { class: 'study-title' }, title), h('span', { class: 'study-mode' }, (filterLabel ? filterLabel + ' · ' : '') + (free ? 'Repaso libre · no cambia tus fechas' : 'Repetición espaciada'))),
      h('div', { class: 'bar-actions' }, pomoW.el, ambBtn, starBtn, undoBtn, soundBtn)),
    progressBar, progress, stage, answerBar, hint);
  root.innerHTML = '';
  root.append(page);

  let current = null; // { card, note, flipped, el, shownAt }
  const history = [];
  let busy = false;

  function updateProgress() {
    if (free) {
      progress.innerHTML = '';
      progress.append(h('span', {}, h('b', {}, done.count), ' vistas'), h('span', {}, h('b', {}, q.free.length), ' por ver'));
      const pct = total0 ? done.count / (done.count + q.free.length) : 1;
      progressBar.firstChild.style.width = Math.round(pct * 100) + '%';
      return;
    }
    const eod = store.endOfToday();
    const learnCount = [...q.learning].filter((id) => { const c = store.state.cards.get(id); return c && c.due <= eod; }).length;
    progress.innerHTML = '';
    progress.append(
      h('span', { class: 'pc new' }, h('b', {}, q.fresh.length), ' nuevas'),
      h('span', { class: 'pc learn' }, h('b', {}, learnCount), ' aprendiendo'),
      h('span', { class: 'pc review' }, h('b', {}, q.review.length), ' repasos'));
    const remaining = q.fresh.length + learnCount + q.review.length;
    progressBar.firstChild.style.width = Math.round((done.count / Math.max(1, done.count + remaining)) * 100) + '%';
  }

  async function show(dir = 'in', forcedId = null) {
    const id = forcedId || pickNext();
    if (!id) return finish();
    const card = store.state.cards.get(id);
    const note = card && store.state.notes.get(card.noteId);
    if (!card || !note || note.deleted) { dropFromQueues(id); return show(dir); }
    const front = h('div', { class: 'face front' }, h('div', { class: 'face-inner prose', html: renderFace(note, card, 'front') }));
    const back = h('div', { class: 'face back' }, h('div', { class: 'face-inner prose', html: renderFace(note, card, 'back') }));
    const flipper = h('div', { class: 'card3d' }, front, back);
    const mover = h('div', { class: 'card-mover enter-' + dir }, flipper);
    if (!free && card.state === 'new') flipper.append(h('span', { class: 'badge-new' }, 'nueva'));
    front.append(h('span', { class: 'badge-star', 'aria-hidden': 'true' }, '★'));
    back.append(h('span', { class: 'badge-star', 'aria-hidden': 'true' }, '★'));
    if (note.tags?.length) front.append(h('div', { class: 'face-tags' }, note.tags.slice(0, 4).map((t) => h('span', {}, '#' + t))));
    stage.innerHTML = '';
    stage.append(mover);
    await Promise.all([hydrate(front), hydrate(back)]);
    requestAnimationFrame(() => mover.classList.remove('enter-' + dir));
    current = { card, note, flipped: false, el: mover, flipper, shownAt: Date.now() };
    attachGestures(mover);
    fitTouch();
    paintStar();
    answerBar.innerHTML = '';
    answerBar.append(btn('Mostrar respuesta', { cls: 'primary wide show-btn', onClick: flip }));
    hint.textContent = matchMedia('(pointer: coarse)').matches ? 'Toca la tarjeta para voltearla' : 'Espacio para voltear';
    updateProgress();
  }

  function flip() {
    if (!current || current.flipped) return;
    audio.unlock();
    current.flipped = true;
    current.flipper.classList.add('flipped');
    audio.paper();
    fitTouch();
    answerBar.innerHTML = '';
    if (free) {
      answerBar.append(h('div', { class: 'rate-grid two' },
        h('button', { class: 'rate again', onclick: () => rateFree(false) }, h('b', {}, 'Repasar de nuevo'), h('small', {}, 'vuelve en un rato · 1')),
        h('button', { class: 'rate good', onclick: () => rateFree(true) }, h('b', {}, 'Lo sabía'), h('small', {}, 'siguiente · 3'))));
      hint.textContent = matchMedia('(pointer: coarse)').matches ? 'Desliza → lo sabía · ← repasar de nuevo' : 'Teclas 1 y 3';
    } else {
      const pv = preview(current.card, Date.now(), schedOpts());
      answerBar.append(h('div', { class: 'rate-grid' }, RATINGS.map((r) => h('button', { class: 'rate ' + r.cls, onclick: () => rate(r.g) },
        h('b', {}, r.label), h('small', {}, pv[r.g].label)))));
      hint.textContent = matchMedia('(pointer: coarse)').matches ? 'Desliza: ← otra vez · ↓ difícil · → bien · ↑ fácil' : 'Teclas 1 · 2 · 3 · 4 — Z deshace';
      if (!store.state.settings.seenGestureHint && matchMedia('(pointer: coarse)').matches) {
        toast('Tip: después de voltear, desliza la tarjeta para calificar 🍃', { ms: 4200 });
        store.saveSettings({ seenGestureHint: true });
      }
    }
  }

  function dropFromQueues(id) {
    q.review = q.review.filter((x) => x !== id);
    q.fresh = q.fresh.filter((x) => x !== id);
    q.free = q.free.filter((x) => x !== id);
    q.learning.delete(id);
  }

  function flyOut(g) {
    const dir = { 1: 'left', 2: 'down', 3: 'right', 4: 'up' }[g] || 'right';
    if (current?.el) current.el.classList.add('leave-' + dir);
    return new Promise((r) => setTimeout(r, 230));
  }

  async function rate(g) {
    if (!current || !current.flipped || busy) return;
    busy = true;
    const { card } = current;
    const before = { ...card };
    const snapshot = { review: [...q.review], fresh: [...q.fresh], learning: new Set(q.learning), shownReviews: q.shownReviews };
    const now = Date.now();
    const next = schedule(card, g, now, schedOpts());
    audio.soft(g);
    const wasReview = card.state === 'review';
    const saved = await store.saveCard(next);
    const log = await store.addReview({ cardId: card.id, noteId: card.noteId, folderId: card.folderId, rating: g, prevState: card.state, mode: 'fsrs', ms: now - current.shownAt, interval: next.due - now });
    history.push({ before, logId: log.id, snapshot, done: { ...done } });
    undoBtn.disabled = false;
    dropFromQueues(card.id);
    if (wasReview) q.shownReviews++;
    if ((saved.state === 'learning' || saved.state === 'relearning') && saved.due <= store.endOfToday()) q.learning.add(saved.id);
    done.count++;
    if (g === 1) done.again++;
    await flyOut(g);
    busy = false;
    show(g === 1 ? 'left' : 'right');
  }

  async function rateFree(knew) {
    if (!current || !current.flipped || busy) return;
    busy = true;
    const id = current.card.id;
    audio.soft(knew ? 3 : 1);
    await store.addReview({ cardId: id, noteId: current.card.noteId, folderId: current.card.folderId, rating: knew ? 3 : 1, prevState: current.card.state, mode: 'free', ms: Date.now() - current.shownAt });
    q.free.shift();
    if (!knew) q.free.splice(Math.min(q.free.length, 4 + Math.floor(Math.random() * 3)), 0, id);
    done.count++;
    if (!knew) done.again++;
    await flyOut(knew ? 3 : 1);
    busy = false;
    show(knew ? 'right' : 'left');
  }

  async function undo() {
    if (free || busy) return;
    const last = history.pop();
    if (!last) return;
    busy = true;
    await store.restoreCard(last.before);
    await store.removeReview(last.logId);
    q.review = last.snapshot.review; q.fresh = last.snapshot.fresh; q.learning = last.snapshot.learning; q.shownReviews = last.snapshot.shownReviews;
    done.count = last.done.count; done.again = last.done.again;
    undoBtn.disabled = !history.length;
    busy = false;
    // vuelve a mostrar exactamente esa tarjeta
    const card = store.state.cards.get(last.before.id);
    if (card.state === 'review' && !q.review.includes(card.id)) q.review.unshift(card.id);
    else if (card.state === 'new' && !q.fresh.includes(card.id)) q.fresh.unshift(card.id);
    else if (card.state !== 'review' && card.state !== 'new') q.learning.add(card.id);
    await show('left', card.id);
    toast('Calificación deshecha');
  }

  function paintStar() {
    const on = !!(current && store.state.notes.get(current.note.id)?.starred);
    starBtn.disabled = !current;
    starBtn.classList.toggle('on', on);
    starBtn.innerHTML = '';
    starBtn.append(icon(on ? 'starFill' : 'star', 20));
    current?.flipper.classList.toggle('is-starred', on);
  }

  async function toggleStar() {
    if (!current) return;
    const n = store.state.notes.get(current.note.id);
    if (!n) return;
    const on = !n.starred;
    await store.patchNote(n.id, { starred: on });
    current.note = store.state.notes.get(n.id);
    paintStar();
    toast(on ? '★ Marcada como crítica' : 'Quitada de críticas', { ms: 1500 });
  }

  function finish() {
    current = null;
    paintStar();
    const mins = Math.max(1, Math.round((Date.now() - startedAt) / 60000));
    const s = stats();
    const laterToday = free ? 0 : [...q.learning].filter((id) => { const c = store.state.cards.get(id); return c && c.due <= store.endOfToday(); }).length;
    if (done.count) audio.bell();
    stage.innerHTML = '';
    answerBar.innerHTML = '';
    hint.textContent = '';
    updateProgress();
    progressBar.firstChild.style.width = '100%';
    const nothing = !done.count;
    stage.append(h('div', { class: 'done-card' },
      h('div', { class: 'done-leaf' }, icon(nothing ? 'sun' : 'sprout', 44)),
      h('h2', {}, nothing ? (total0 ? 'Todo listo por ahora' : 'Nada pendiente aquí') : 'Sesión terminada'),
      nothing
        ? h('p', {}, free ? (filterLabel ? `No hay tarjetas con ${filterLabel} aquí.` : 'Esta carpeta aún no tiene tarjetas.') : `No hay tarjetas ${filterLabel ? `con ${filterLabel} ` : ''}para hoy. Puedes usar el repaso libre o descansar con tranquilidad.`)
        : h('p', {}, `Repasaste ${done.count} ${done.count === 1 ? 'tarjeta' : 'tarjetas'} en ${mins} min.`),
      !nothing ? h('p', { class: 'encourage' }, encouragement(s)) : null,
      laterToday ? h('p', { class: 'muted' }, `Quedan ${laterToday} en aprendizaje para más tarde hoy.`) : null,
      h('div', { class: 'row gap center wrap' },
        btn('Volver', { cls: 'primary', icon: 'back', onClick: () => { location.hash = folderId ? '#/folder/' + folderId : '#/'; } }),
        !free && laterToday ? btn('Seguir con las de aprendizaje', { cls: 'ghost', icon: 'refresh', onClick: () => { show('in'); } }) : null,
        !free ? btn('Repaso libre', { cls: 'ghost', icon: 'shuffle', onClick: () => { location.hash = `#/study/${folderId || 'all'}?mode=free${filter?.tag ? '&tag=' + encodeURIComponent(filter.tag) : ''}${filter?.starred ? '&starred=1' : ''}`; } }) : null)));
  }

  // ───── gestos ─────
  // Si el contenido de la cara visible es largo, el deslizamiento vertical se usa para hacer scroll.
  function fitTouch() {
    if (!current) return;
    const inner = current.flipper.querySelector(current.flipped ? '.back .face-inner' : '.front .face-inner');
    const scrolls = inner && inner.scrollHeight > inner.clientHeight + 4;
    current.el.style.touchAction = scrolls ? 'pan-y' : 'none';
    current.vertical = !scrolls;
  }

  function attachGestures(el) {
    let sx = 0; let sy = 0; let dx = 0; let dy = 0; let active = false; let moved = false;
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || busy) return;
      if (e.target.closest('a, button, input, textarea')) return;
      active = true; moved = false; sx = e.clientX; sy = e.clientY; dx = 0; dy = 0;
      el.classList.add('dragging');
    });
    el.addEventListener('pointermove', (e) => {
      if (!active) return;
      dx = e.clientX - sx; dy = e.clientY - sy;
      if (Math.abs(dx) + Math.abs(dy) > 8) {
        if (!moved) { try { el.setPointerCapture(e.pointerId); } catch { /* sin captura */ } }
        moved = true;
      }
      if (moved && current?.flipped) {
        el.style.transform = `translate(${dx}px, ${dy * 0.6}px) rotate(${dx / 24}deg)`;
        el.dataset.swipe = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
        const strength = Math.min(1, Math.max(Math.abs(dx), Math.abs(dy)) / 110);
        el.style.setProperty('--swipe', strength.toFixed(2));
      }
    });
    const end = () => {
      if (!active) return;
      active = false;
      el.classList.remove('dragging');
      const dist = Math.max(Math.abs(dx), Math.abs(dy));
      if (!moved) { if (!current?.flipped) flip(); el.style.transform = ''; return; }
      if (current?.flipped && dist > 90) {
        const horiz = Math.abs(dx) > Math.abs(dy);
        el.style.transform = '';
        delete el.dataset.swipe;
        if (free) { if (horiz) rateFree(dx > 0); else el.style.transform = ''; return; }
        if (!horiz && !current.vertical) { el.style.setProperty('--swipe', '0'); return; }
        const g = horiz ? (dx > 0 ? 3 : 1) : (dy > 0 ? 2 : 4);
        rate(g);
        return;
      }
      el.style.transform = '';
      delete el.dataset.swipe;
      el.style.setProperty('--swipe', '0');
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  }

  // ───── teclado ─────
  const onKey = (e) => {
    if (e.target.closest && e.target.closest('input, textarea, select')) return;
    if (document.querySelector('.overlay')) return;
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if (current && !current.flipped) flip();
      else if (current && current.flipped && e.key === ' ' && !free) rate(3);
      else if (current && current.flipped && e.key === ' ' && free) rateFree(true);
      return;
    }
    if (current?.flipped && ['1', '2', '3', '4'].includes(e.key)) {
      e.preventDefault();
      if (free) { if (e.key === '1') rateFree(false); else if (e.key === '3' || e.key === '4') rateFree(true); }
      else rate(+e.key);
    } else if (e.key.toLowerCase() === 'z' && !e.ctrlKey && !e.metaKey) undo();
    else if (e.key.toLowerCase() === 's' && !e.ctrlKey && !e.metaKey) toggleStar();
    else if (e.key === 'Escape') location.hash = folderId ? '#/folder/' + folderId : '#/';
  };
  document.addEventListener('keydown', onKey);

  if (!total0 && !free) {
    // nada que estudiar: muestra mensaje amable
    finish();
  } else if (!total0 && free) {
    finish();
  } else show('in');

  return () => {
    document.removeEventListener('keydown', onKey);
    audio.stopAmbient();
    pomoW.destroy();
  };
}
