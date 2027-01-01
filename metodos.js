// Métodos de estudio y combinaciones (los mismos de la guía en PDF).
export const METHODS = {
  recall: { name: 'Active recall', icon: 'brain', color: 'lavender', what: 'Sacar la información de tu cabeza sin mirar, en vez de volver a leerla.',
    steps: ['Guarda el apunte.', 'En una hoja en blanco escribe todo lo que te acuerdes.', 'Abre el apunte y compara.', 'Con otro color agrega lo que faltó: eso es lo que tienes que estudiar.'],
    tip: 'Espera un minuto antes de mirar. Ese esfuerzo es lo que hace que se quede.', error: 'Mirar apenas te trabas.' },
  espaciada: { name: 'Repetición espaciada', icon: 'calendar', color: 'sky', what: 'Repasar lo mismo varias veces, cada vez más separado.',
    steps: ['Crea las tarjetas el mismo día.', 'Repasa las pendientes todos los días.', 'Responde antes de girar.', 'Rehaz los errores a los 3 días.'],
    tip: 'Hojas elige por ti qué tarjeta toca cada día.', error: 'Juntar todo para el domingo.' },
  cornell: { name: 'Apunte corto', icon: 'edit', color: 'clay', what: 'Media página con tus palabras: ideas a la derecha, preguntas a la izquierda y un resumen abajo.',
    steps: ['Anota ideas cortas, no frases copiadas.', 'Escribe al lado la pregunta que responde cada idea.', 'Resume todo en 1 o 2 líneas.', 'Tapa las ideas y responde las preguntas.'],
    tip: 'Si no cabe en una página, estás copiando y no eligiendo.', error: 'Pasarlo en limpio.' },
  esquema: { name: 'Esquema con flechas', icon: 'refresh', color: 'sage', what: 'Dibujar un proceso en orden: qué entra, qué ocurre y qué sale.',
    steps: ['Escribe las etapas en orden.', 'Únelas con flechas.', 'En cada flecha anota qué cambia.', 'Tápalo y dibújalo de memoria.'],
    tip: 'Un dibujo feo hecho por ti sirve más que uno lindo copiado.', error: 'Copiarlo del libro sin cerrarlo nunca.' },
  tabla: { name: 'Tabla de comparación', icon: 'grid', color: 'mist', what: 'Poner lado a lado dos cosas que se parecen y se confunden.',
    steps: ['Una columna por cada cosa.', 'Filas con lo que las diferencia.', 'Tapa una columna y dila de memoria.', 'Haz una tarjeta por cada diferencia.'],
    tip: 'Busca la diferencia que la PAES podría preguntar.', error: 'Escribir solo en qué se parecen.' },
  mapa: { name: 'Mapa conceptual', icon: 'atom', color: 'moss', what: 'Conectar las partes de un tema con palabras que explican la unión.',
    steps: ['Pon el tema arriba.', 'Elige entre 5 y 10 palabras clave.', 'Únelas y escribe por qué se unen.', 'Hazlo con el libro cerrado y después completa.'],
    tip: 'Sirve mucho para cerrar una unidad.', error: 'Llenarlo de frases largas.' },
  feynman: { name: 'Explicar en voz alta', icon: 'language', color: 'rose', what: 'Contar el tema con palabras simples, como si le enseñaras a alguien.',
    steps: ['Cierra el cuaderno.', 'Explica 2 o 3 minutos.', 'Anota dónde te trabaste.', 'Vuelve solo a esa parte y explica de nuevo.'],
    tip: 'Si usas una palabra difícil, explícala también.', error: 'Leer el apunte en voz alta.' },
  escalera: { name: 'Ejercicios en escalera', icon: 'mountain', color: 'honey', what: 'Practicar de fácil a difícil, quitando ayuda en cada paso.',
    steps: ['Tapa un ejemplo resuelto y hazlo tú.', '5 fáciles con el apunte a la vista.', '10 tipo PAES sin mirar.', 'Días después, con reloj.'],
    tip: 'Con 7 de 10 buenas pasas al tema siguiente.', error: 'Leer la solución y seguir sin rehacerla.' },
  errores: { name: 'Cuaderno de errores', icon: 'pencil', color: 'clay', what: 'Anotar cada error y su causa para que no se repita.',
    steps: ['Copia el ejercicio en corto.', 'Escribe la causa: contenido, cálculo, lectura o tiempo.', 'Anota cómo se hacía, en una línea.', 'Rehazlo a los 3 días sin mirar.'],
    tip: 'Son los puntos más fáciles de recuperar.', error: 'Anotar solo la respuesta correcta.' },
  mezclar: { name: 'Mezclar temas', icon: 'shuffle', color: 'mist', what: 'Hacer ejercicios de temas distintos revueltos, como en la prueba.',
    steps: ['Junta 3 temas que ya viste.', 'Toma 4 ejercicios de cada uno y revuélvelos.', 'Antes de resolver, di de qué tema es.', 'Anota en cuál dudaste.'],
    tip: 'Vas a tener más malas. Es normal: cuesta más y enseña más.', error: 'Mezclar temas que todavía no entiendes.' },
  reloj: { name: 'Con reloj', icon: 'timer', color: 'stone', what: 'Practicar con el tiempo real de la prueba.',
    steps: ['Cuenta las preguntas.', 'Calcula unos 2 minutos por cada una. En M1, 2 y medio.', 'Si pasas de 3 minutos, márcala y sigue.', 'Vuelve a las marcadas al final.'],
    tip: 'Primero que salga bien; después, rápido.', error: 'Usar reloj con un tema que recién conoces.' },
  tarjetas: { name: 'Tarjetas', icon: 'cards', color: 'lavender', what: 'Una pregunta por tarjeta para lo que hay que saber de memoria.',
    steps: ['Escríbelas como pregunta.', 'Una sola idea por tarjeta.', 'Responde antes de girar.', 'Repasa las pendientes cada día.'],
    tip: 'Usa las tarjetas listas de cada sesión y agrega las tuyas.', error: 'Pasar un resumen completo a una tarjeta.' },
};

/** Combinación recomendada según el tipo de tema. */
export const COMBO = {
  calc: ['cornell', 'recall', 'escalera', 'errores'],
  proc: ['esquema', 'feynman', 'recall', 'tarjetas'],
  names: ['tabla', 'tarjetas', 'recall'],
  comp: ['tabla', 'recall', 'mezclar'],
  mapa: ['mapa', 'feynman', 'recall'],
  text: ['reloj', 'errores'],
};

const st = (g, w, t, d, m = null) => ({ g, w, t, d, m });

const NOTE = {
  calc: ['Escribe la regla con tus palabras y un ejemplo resuelto. Nada más.', 'cornell'],
  proc: ['Dibuja el proceso con flechas: qué entra, qué pasa y qué sale.', 'esquema'],
  names: ['Haz una tabla: nombre, cómo se reconoce y para qué sirve.', 'tabla'],
  comp: ['Haz una tabla con una columna por cada cosa y anota las diferencias.', 'tabla'],
  mapa: ['Haz un mapa con 5 a 10 palabras clave y escribe por qué se unen.', 'mapa'],
};
const REMEMBER = {
  calc: ['Tapa la solución y resuelve el ejemplo otra vez. Después di la regla en voz alta.', 'recall'],
  proc: ['Tapa el esquema y dibújalo de memoria. Explícalo en voz alta.', 'feynman'],
  names: ['Tapa una columna de la tabla y dila de memoria.', 'recall'],
  comp: ['Tapa una columna y di las diferencias sin mirar.', 'recall'],
  mapa: ['Cierra todo y explica el mapa en 2 minutos, en voz alta.', 'feynman'],
};

export function theorySteps(topic, ses) {
  const where = `material ${topic.code} de Filadd`;
  if (ses.kind === 'text') {
    return [
      st('study', 5, 'Responde sin saber', 'Intenta contestar las 2 preguntas de esta sesión. No importa si fallas.', 'recall'),
      st('study', 12, 'Entiende la idea', `Lee en tu resumen o en el ${where} solo lo de hoy: ${ses.title.toLowerCase()}.`),
      st('practice', 28, 'Un texto con reloj', 'Unos 2 minutos por pregunta, con la lectura incluida. Al margen, 1 o 2 palabras por párrafo.', 'reloj'),
      st('errors', 12, 'Corrige con el texto', 'Por cada mala: qué línea prueba la correcta y por qué la tuya era trampa.', 'errores'),
      st('errors', 8, 'Anota la trampa', 'El tipo de trampa y las palabras que no conocías, a tus tarjetas.', 'tarjetas'),
    ];
  }
  const understand = topic.dif >= 3
    ? `Este tema es de los difíciles: aquí sí conviene el video. Ve la cápsula del ${where}, con pausa antes de cada ejemplo.`
    : `Lee esta parte en tu resumen. Si algo no queda claro, ve solo esa cápsula (${where}).`;
  const fis = topic.s === 'FIS' && ses.kind !== 'comp';
  const practice = ses.kind === 'calc' ? [
    st('practice', 9, '5 fáciles', `Con el apunte a la vista. ${fis ? 'Dibuja la situación antes de calcular.' : topic.s === 'QUI' ? 'Escribe siempre las unidades.' : 'Que salga el procedimiento, sin apuro.'}`, 'escalera'),
    st('practice', 16, '10 tipo PAES sin mirar', 'Guía de Filadd o preguntas DEMRE. Dale 3 minutos a cada una antes de ver la solución.', 'escalera'),
    st('practice', 5, 'Corrige', 'Cada mala, al cuaderno de errores con su causa.', 'errores'),
  ] : [
    st('practice', 6, 'Pasa lo de memoria a tarjetas', 'Agrega las 2 tarjetas de esta sesión y crea 2 o 3 tuyas.', 'tarjetas'),
    st('practice', 18, '10 preguntas tipo PAES', topic.s === 'BIO' ? 'Sin mirar. Si hay gráfico o experimento, ubica primero qué cambian y qué miden.' : 'Sin mirar. Descarta dos alternativas y compara las otras.', 'recall'),
    st('practice', 6, 'Corrige', 'Cada mala, al cuaderno de errores con su causa.', 'errores'),
  ];
  return [
    st('study', 5, 'Responde sin saber', 'Intenta contestar las 2 preguntas de esta sesión. No importa si fallas: preparan la cabeza.', 'recall'),
    st('study', 20, 'Entiende', understand),
    st('study', 10, 'Apunta', NOTE[ses.kind][0], NOTE[ses.kind][1]),
    st('study', 10, 'Recuerda sin mirar', REMEMBER[ses.kind][0], REMEMBER[ses.kind][1]),
    ...practice,
  ];
}

export function practiceSteps({ subject, focus, revs, firm }) {
  const warm = revs.length
    ? st('practice', 12, `Repaso: ${revs.join(' y ')}`, 'Ya pasaron unos días. Rehaz sin mirar los ejercicios que te salieron malos, o 3 preguntas nuevas.', 'espaciada')
    : st('practice', 8, 'Calienta', 'Rehaz 2 errores del cuaderno, sin mirar la solución.', 'errores');
  if (subject === 'LEC') {
    return [
      st('practice', 40, '1 o 2 textos con reloj', 'Unos 2 minutos por pregunta. Marca la habilidad de cada una: localizar, interpretar o evaluar.', 'reloj'),
      st('errors', 20, 'Corrige con el texto', 'Qué línea prueba la correcta y qué trampa tenía la tuya.', 'errores'),
    ];
  }
  return [
    warm,
    st('practice', 26, `10 preguntas de ${focus}`, firm ? 'Vuelve primero al ejemplo de tu apunte. Después, tipo PAES sin mirar.' : 'Tipo PAES, sin mirar el apunte. Dale 3 minutos a cada una antes de ver la solución.', 'escalera'),
    st('practice', 25, '10 más con reloj', `Pon ${subject === 'M1' ? 25 : 20} minutos. Si una pasa de 3 minutos, márcala y sigue.`, 'reloj'),
    st('errors', 15, 'Corrige y anota', 'Causa de cada error: contenido, cálculo, lectura o tiempo.', 'errores'),
  ];
}

export function reviewSteps(names) {
  const [a, b] = names;
  return [
    st('practice', 25, `La mitad: ${a}`, 'Es lo de estos días. 8 a 10 ejercicios sin mirar.', 'recall'),
    st('practice', 15, b ? `Un tercio: ${b}` : 'Un tercio: algo más antiguo', '5 ejercicios. Si no te acuerdas, mira solo la regla.', 'espaciada'),
    st('practice', 10, 'El resto, revuelto', '4 ejercicios de temas anteriores. Antes de resolver, di de qué tema es cada uno.', 'mezclar'),
    st('errors', 15, 'Corrige y anota', 'Causa de cada error y en qué tema dudaste.', 'errores'),
  ];
}

export const MINI_STEPS = [
  st('practice', 45, 'Mini ensayo de Ciencias', 'De Filadd, con lo que ya viste de Química, Biología y Física. Con reloj: 2 minutos por pregunta.', 'reloj'),
  st('errors', 30, 'Corrige el mismo día', 'Rehaz las malas y las que adivinaste. Anota la causa.', 'errores'),
];
export const miniSteps = (s, n) => [
  st('practice', 45, s === 'LEC' ? 'Mini ensayo de Lectora' : 'Mini ensayo de Ciencias', s === 'LEC' ? `Unos 2 o 3 textos de Filadd, ${n} preguntas, con reloj y sin pausas.` : `${n} preguntas de Filadd de lo que ya viste de Química, Biología y Física. Con reloj: 2 minutos por pregunta.`, 'reloj'),
  st('errors', 30, 'Corrige el mismo día', 'Rehaz las malas y las que adivinaste. Anota la causa.', 'errores'),
];
export const EXAM_STEPS = [
  st('practice', 5, 'Prepara la mesa', 'Celular lejos, agua, hojas y lápiz. Igual que el día de la prueba.'),
  st('practice', 120, 'Ensayo con tiempo real', 'Sin pausas. Marca las dudosas y vuelve al final. No dejes ninguna en blanco: las malas no descuentan.', 'reloj'),
];
export const FIX_STEPS = [
  st('errors', 10, 'Cuenta y anota', 'Tus buenas y, en las malas, la causa: contenido, cálculo, lectura o tiempo.', 'errores'),
  st('errors', 30, 'Rehaz las malas y las dudosas', 'Sin mirar la solución. Recién después compara.', 'recall'),
  st('errors', 10, 'Elige tus 2 temas más débiles', 'Serán el foco de tu práctica de la semana.'),
];
export const CARD_STEPS = [st('cards', 40, 'Tus tarjetas pendientes', 'Responde antes de girar y marca con honestidad.', 'espaciada'), st('cards', 8, 'Las críticas', 'Un repaso rápido a las que tienen estrella.', 'tarjetas')];
export const RESCUE_STEPS = [
  st('practice', 45, 'Termina lo que quedó abierto', 'Algo que marcaste «a medias» o un bloque que no alcanzaste. Si vas al día, rehaz 10 errores del cuaderno.', 'errores'),
  st('plan', 15, 'Mira la semana que viene', 'Abre «Semana» en Mi ruta y revisa los temas.'),
];
