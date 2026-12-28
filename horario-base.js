// Horario: materias, tipos de segmento, configuraciones y horario inicial (editable desde la app).

export const SUBJECTS = [
  { id: 'M1', label: 'M1', color: 'sky', icon: 'calculator' },
  { id: 'QUI', label: 'Química', color: 'rose', icon: 'flask' },
  { id: 'BIO', label: 'Biología', color: 'sage', icon: 'dna' },
  { id: 'FIS', label: 'Física', color: 'mist', icon: 'atom' },
  { id: 'CIE', label: 'Ciencias', color: 'moss', icon: 'leaf' },
  { id: 'LEC', label: 'Lectora', color: 'clay', icon: 'book' },
  { id: 'ENS', label: 'Ensayo', color: 'honey', icon: 'timer' },
  { id: 'REP', label: 'Repaso', color: 'lavender', icon: 'cards' },
  { id: 'PAU', label: 'Pausa', color: 'stone', icon: 'coffee' },
  { id: 'OTR', label: 'Otro', color: 'sand', icon: 'star' },
];

export const SEGMENTS = {
  study: { label: 'Teoría', icon: 'book', focus: true },
  practice: { label: 'Ejercitación', icon: 'pencil', focus: true },
  break: { label: 'Descanso', icon: 'coffee', focus: false },
  cards: { label: 'Repaso de tarjetas', icon: 'cards', focus: true },
  errors: { label: 'Cuaderno de errores', icon: 'edit', focus: true },
  exam: { label: 'Ensayo', icon: 'timer', focus: true },
  plan: { label: 'Planificar', icon: 'calendar', focus: false },
};

const S = (type, min, label = '') => ({ type, min, label });

/** Configuraciones listas para un bloque. */
export const PRESETS = [
  { id: '45-15-30', name: 'Teoría 45 · descanso 15 · práctica 30', segments: [S('study', 45), S('break', 15), S('practice', 30)] },
  { id: 'pomo', name: 'Pomodoro 25/5 × 3', segments: [S('study', 25), S('break', 5), S('study', 25), S('break', 5), S('practice', 25), S('break', 5)] },
  { id: 'tp', name: 'Teoría 40 · descanso 10 · práctica 40', segments: [S('study', 40), S('break', 10), S('practice', 40)] },
  { id: 'practica', name: 'Práctica intensa + errores', segments: [S('practice', 40), S('break', 10), S('practice', 25), S('errors', 15)] },
  { id: 'lectora', name: 'Lectora con reloj', segments: [S('practice', 45, 'Textos con tiempo'), S('break', 10), S('errors', 20, 'Corrección: por qué la correcta')] },
  { id: 'cierre', name: 'Cierre del día', segments: [S('cards', 20), S('errors', 10), S('plan', 10, 'Mirar el plan de mañana')] },
  { id: 'ensayo-m1', name: 'Ensayo M1 (2 h 20)', segments: [S('exam', 140, 'Ensayo M1')] },
  { id: 'ensayo-cie', name: 'Ensayo Ciencias (2 h 40)', segments: [S('exam', 160, 'Ensayo Ciencias')] },
  { id: 'ensayo-lec', name: 'Ensayo Lectora (2 h 30)', segments: [S('exam', 150, 'Ensayo Lectora')] },
];

let n = 0;
const bid = () => 'b' + (++n).toString(36) + Math.random().toString(36).slice(2, 6);
const B = (start, subject, title, segments, folderId = null) => ({ id: bid(), start, subject, title, segments, folderId });

// Días con turno 2027 (enero a junio) y días libres especiales.
const WORKDAYS = [
  '2027-01-06', '2027-01-07', '2027-01-11', '2027-01-12', '2027-01-15', '2027-01-20', '2027-01-21', '2027-01-25', '2027-01-26', '2027-01-29',
  '2027-02-03', '2027-02-04', '2027-02-08', '2027-02-09', '2027-02-12', '2027-02-17', '2027-02-18', '2027-02-22', '2027-02-23', '2027-02-26',
  '2027-03-03', '2027-03-04', '2027-03-08', '2027-03-09', '2027-03-12', '2027-03-17', '2027-03-18', '2027-03-22', '2027-03-23', '2027-03-30', '2027-03-31',
  '2027-04-01', '2027-04-05', '2027-04-06', '2027-04-09', '2027-04-14', '2027-04-15', '2027-04-19', '2027-04-20', '2027-04-23', '2027-04-28', '2027-04-29',
  '2027-05-03', '2027-05-04', '2027-05-07', '2027-05-12', '2027-05-13', '2027-05-17', '2027-05-18', '2027-05-26', '2027-05-27', '2027-05-31',
  '2027-06-01', '2027-06-04', '2027-06-23', '2027-06-24', '2027-06-29',
];
const REST_DAYS = ['2026-12-31', '2027-01-01', '2027-03-26', '2027-03-27', '2027-05-01', '2027-05-21', '2027-06-12'];

export function defaultSchedule() {
  const libre = {
    id: 'libre', name: 'Día libre', color: 'sage',
    blocks: [
      B('07:00', 'M1', 'M1 · Teoría', [S('study', 45), S('break', 15), S('practice', 30)]),
      B('08:45', 'QUI', 'Química', [S('study', 40), S('break', 10), S('practice', 40)]),
      B('10:30', 'M1', 'M1 · Práctica', [S('practice', 40), S('break', 10), S('practice', 25), S('errors', 15)]),
      B('12:00', 'PAU', 'Almuerzo', [S('break', 60, 'Almuerzo y descanso')]),
      B('13:00', 'CIE', 'Biología / Física', [S('study', 40), S('break', 10), S('practice', 40)]),
      B('14:45', 'LEC', 'Lectora', [S('practice', 45, 'Textos con tiempo'), S('break', 10), S('errors', 20, 'Corrección: por qué la correcta')]),
      B('16:15', 'REP', 'Cierre del día', [S('cards', 20), S('errors', 10), S('plan', 10, 'Mirar el plan de mañana')]),
    ],
  };
  const turno = {
    id: 'turno', name: 'Día con turno', color: 'sky',
    blocks: [
      B('17:00', 'M1', 'M1', [S('study', 45), S('break', 15), S('practice', 30)]),
      B('18:45', 'CIE', 'Ciencias', [S('study', 40), S('break', 10), S('practice', 40)]),
      B('20:15', 'REP', 'Cierre del día', [S('cards', 25), S('errors', 10), S('plan', 10, 'Mirar el plan de mañana')]),
    ],
  };
  const sabado = {
    id: 'sabado', name: 'Sábado de ensayo', color: 'honey',
    blocks: [
      B('07:00', 'ENS', 'Ensayo', [S('exam', 140, 'Ensayo con tiempo real')]),
      B('09:40', 'ENS', 'Corrección del ensayo', [S('errors', 50, 'Corregir y anotar cada error'), S('break', 10)]),
      B('11:00', 'REP', 'Repaso de tarjetas', [S('cards', 45), S('break', 15)]),
      B('14:45', 'REP', 'Bloque de rescate', [S('practice', 60, 'Lo que quedó pendiente en la semana'), S('plan', 15, 'Planificar la semana')]),
    ],
  };
  const overrides = { '2026-12-28': 'libre', '2026-12-29': 'libre', '2026-12-30': 'libre' };
  for (const d of WORKDAYS) overrides[d] = 'turno';
  for (const d of REST_DAYS) overrides[d] = '-';
  return {
    templates: [libre, turno, sabado],
    week: {
      A: ['libre', 'libre', 'libre', 'libre', 'libre', 'sabado', '-'],
      B: ['libre', 'libre', 'libre', 'libre', 'libre', 'sabado', '-'],
      alternate: false,
      refMonday: '2027-01-04',
    },
    overrides,
    autoAdvance: true,
    pauseMusicOnBreak: true,
    keepAwake: true,
  };
}

// ───────── utilidades de tiempo ─────────
export const toMin = (hhmm) => { const [h, m] = String(hhmm || '0:0').split(':').map(Number); return (h || 0) * 60 + (m || 0); };
export const fmtMin = (min) => { const m = ((Math.round(min) % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
export const blockMinutes = (b) => (b.segments || []).reduce((s, x) => s + (+x.min || 0), 0);
export const blockEnd = (b) => toMin(b.start) + blockMinutes(b);
export const subjectOf = (id) => SUBJECTS.find((s) => s.id === id) || SUBJECTS[SUBJECTS.length - 1];
export const segOf = (type) => SEGMENTS[type] || SEGMENTS.study;
export const segLabel = (seg) => seg.label || segOf(seg.type).label;

export function fmtDuration(min) {
  const h = Math.floor(min / 60); const m = Math.round(min % 60);
  if (!h) return `${m} min`;
  return m ? `${h} h ${m}` : `${h} h`;
}
