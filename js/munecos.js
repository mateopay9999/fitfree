/* Muñecos que hacen el ejercicio.
 *
 * Dibujo original en SVG, hecho a mano aquí. No se descarga ninguna imagen:
 * pesa unos pocos KB, funciona sin conexión, se adapta al tema claro y oscuro
 * y se puede animar, que es la gracia.
 *
 * Cómo funciona: cada movimiento son dos o tres POSTURAS. El muñeco va de una
 * a la siguiente y vuelve, interpolando. No hay librerías ni dependencias.
 *
 * Las posturas son un esquema, no una guía de técnica. La técnica está escrita
 * en el texto de cada ejercicio, y lo que de verdad corrige la postura es un
 * profesional mirándote.
 */

const NS = 'http://www.w3.org/2000/svg';

/* El lienzo. El suelo queda en y=122. */
const ANCHO = 120;
const ALTO = 132;
const SUELO = 122;

/* -------------------------------------------------------------- Posturas
 *
 * Cada postura:
 *   { cabeza:[x,y], cuello:[x,y], cadera:[x,y],
 *     brazos:  [[hombro, codo, mano], [hombro, codo, mano]],
 *     piernas: [[cadera, rodilla, pie], [cadera, rodilla, pie]] }
 *
 * Primer brazo/pierna = el lado cercano (se dibuja sólido).
 * Segundo = el lado lejano (se dibuja más tenue, da profundidad).
 */

/** De pie, de perfil mirando a la derecha. Base de muchas posturas. */
function dePie() {
  return {
    cabeza: [58, 24], cuello: [57, 34], cadera: [56, 68],
    brazos: [[57, 38, 59, 53, 60, 68], [54, 38, 55, 53, 56, 68]],
    piernas: [[56, 68, 57, 95, 57, SUELO], [53, 68, 54, 95, 54, SUELO]]
  };
}

/** Atajo: construye una postura a partir de listas planas. */
function p(cabeza, cuello, cadera, brazo1, brazo2, pierna1, pierna2) {
  return { cabeza, cuello, cadera, brazos: [brazo1, brazo2], piernas: [pierna1, pierna2] };
}

const MOVIMIENTOS = {

  /* ---------------------------------------------------------- Empuje */

  'banca': {
    equipo: 'barra', escena: 'banco', titulo: 'Press de banca',
    posturas: [
      p([26, 70], [36, 72], [72, 76],
        [40, 74, 40, 57, 40, 40], [40, 77, 40, 60, 40, 43],
        [72, 76, 90, 92, 88, 112, 97, 120], [72, 79, 87, 95, 85, 112, 94, 120]),
      p([26, 70], [36, 72], [72, 76],
        [40, 74, 28, 60, 42, 52], [40, 77, 28, 63, 42, 55],
        [72, 76, 90, 92, 88, 112, 97, 120], [72, 79, 87, 95, 85, 112, 94, 120])
    ]
  },

  'press-alto': {
    equipo: 'barra-manos', escena: 'suelo', titulo: 'Press por encima de la cabeza', frente: true,
    posturas: [
      p([60, 24], [60, 34], [60, 70],
        [49, 38, 38, 46, 38, 34], [71, 38, 82, 46, 82, 34],
        [55, 70, 52, 94, 52, 114, 44, 122], [65, 70, 68, 94, 68, 114, 76, 122]),
      p([60, 26], [60, 34], [60, 70],
        [49, 38, 44, 24, 42, 11], [71, 38, 76, 24, 78, 11],
        [55, 70, 52, 94, 52, 114, 44, 122], [65, 70, 68, 94, 68, 114, 76, 122])
    ]
  },

  'lateral': {
    equipo: 'mancuernas', escena: 'suelo', titulo: 'Elevación lateral', frente: true,
    posturas: [
      p([60, 24], [60, 34], [60, 70],
        [49, 38, 45, 52, 43, 66], [71, 38, 75, 52, 77, 66],
        [55, 70, 52, 94, 52, 114, 44, 122], [65, 70, 68, 94, 68, 114, 76, 122]),
      p([60, 24], [60, 34], [60, 70],
        [49, 38, 33, 36, 19, 38], [71, 38, 87, 36, 101, 38],
        [55, 70, 52, 94, 52, 114, 44, 122], [65, 70, 68, 94, 68, 114, 76, 122])
    ]
  },

  'fondos': {
    equipo: 'paralelas', escena: 'ninguna', titulo: 'Fondos',
    posturas: [
      p([58, 30], [55, 40], [52, 72],
        [55, 44, 52, 58, 50, 72], [51, 44, 48, 58, 46, 72],
        [52, 72, 64, 92, 48, 104, 38, 100], [48, 72, 60, 92, 44, 104, 34, 100]),
      p([64, 48], [60, 57], [54, 88],
        [59, 60, 42, 64, 50, 72], [55, 60, 38, 66, 46, 72],
        [54, 88, 68, 106, 50, 116, 40, 112], [50, 88, 64, 106, 46, 116, 36, 112])
    ]
  },

  'triceps-polea': {
    equipo: 'polea-alta', escena: 'suelo', titulo: 'Extensión de tríceps',
    posturas: [
      p([58, 22], [55, 32], [54, 68],
        [55, 36, 58, 54, 46, 46], [51, 36, 54, 54, 42, 48],
        [54, 68, 56, 93, 55, 114, 65, 122], [50, 68, 52, 93, 51, 114, 61, 122]),
      p([58, 22], [55, 32], [54, 68],
        [55, 36, 58, 54, 54, 70], [51, 36, 54, 54, 50, 70],
        [54, 68, 56, 93, 55, 114, 65, 122], [50, 68, 52, 93, 51, 114, 61, 122])
    ]
  },

  'triceps-alto': {
    equipo: 'mancuerna-dos-manos', escena: 'suelo', titulo: 'Tríceps sobre la cabeza',
    posturas: [
      p([58, 26], [55, 36], [54, 70],
        [55, 40, 55, 25, 57, 12], [51, 40, 51, 25, 53, 12],
        [54, 70, 56, 94, 55, 114, 65, 122], [50, 70, 52, 94, 51, 114, 61, 122]),
      p([58, 26], [55, 36], [54, 70],
        [55, 40, 55, 22, 40, 28], [51, 40, 51, 22, 36, 30],
        [54, 70, 56, 94, 55, 114, 65, 122], [50, 70, 52, 94, 51, 114, 61, 122])
    ]
  },

  'flexion': {
    equipo: 'ninguno', escena: 'suelo', titulo: 'Flexiones',
    posturas: [
      p([24, 74], [34, 78], [66, 90],
        [37, 82, 37, 100, 37, 116], [37, 85, 37, 103, 37, 119],
        [66, 90, 86, 102, 102, 114, 108, 122], [66, 93, 86, 105, 102, 117, 108, 122]),
      p([22, 92], [32, 95], [66, 101],
        [35, 98, 24, 110, 37, 116], [35, 101, 24, 113, 37, 119],
        [66, 101, 86, 109, 102, 117, 108, 122], [66, 104, 86, 112, 102, 119, 108, 122])
    ]
  },

  /* ----------------------------------------------------------- Tirón */

  'dominada': {
    equipo: 'barra-fija', escena: 'ninguna', titulo: 'Dominadas', frente: true,
    posturas: [
      p([60, 44], [60, 54], [60, 88],
        [50, 58, 44, 40, 40, 21], [70, 58, 76, 40, 80, 21],
        [55, 88, 52, 108, 56, 124, 48, 128], [65, 88, 68, 108, 64, 124, 72, 128]),
      p([60, 14], [60, 24], [60, 58],
        [50, 28, 39, 27, 40, 21], [70, 28, 81, 27, 80, 21],
        [55, 58, 50, 80, 56, 96, 48, 100], [65, 58, 70, 80, 64, 96, 72, 100])
    ]
  },

  'jalon': {
    equipo: 'polea-alta-dos', escena: 'ninguna', titulo: 'Jalón al pecho', frente: true,
    posturas: [
      p([60, 34], [60, 44], [60, 80],
        [50, 48, 44, 32, 40, 17], [70, 48, 76, 32, 80, 17],
        [55, 80, 46, 98, 50, 116, 42, 120], [65, 80, 74, 98, 70, 116, 78, 120]),
      p([60, 34], [60, 44], [60, 80],
        [50, 48, 41, 59, 46, 50], [70, 48, 79, 59, 74, 50],
        [55, 80, 46, 98, 50, 116, 42, 120], [65, 80, 74, 98, 70, 116, 78, 120])
    ]
  },

  'remo': {
    equipo: 'barra', escena: 'suelo', titulo: 'Remo',
    posturas: [
      p([80, 42], [70, 48], [44, 64],
        [68, 53, 68, 70, 68, 87], [64, 55, 64, 72, 64, 89],
        [44, 64, 46, 92, 44, 114, 54, 122], [40, 64, 42, 92, 40, 114, 50, 122]),
      p([80, 42], [70, 48], [44, 64],
        [68, 53, 80, 64, 68, 66], [64, 55, 76, 66, 64, 68],
        [44, 64, 46, 92, 44, 114, 54, 122], [40, 64, 42, 92, 40, 114, 50, 122])
    ]
  },

  'curl': {
    equipo: 'barra-manos', escena: 'suelo', titulo: 'Curl de bíceps', frente: true,
    posturas: [
      p([60, 24], [60, 34], [60, 70],
        [49, 38, 47, 52, 45, 67], [71, 38, 73, 52, 75, 67],
        [55, 70, 52, 94, 52, 114, 44, 122], [65, 70, 68, 94, 68, 114, 76, 122]),
      p([60, 24], [60, 34], [60, 70],
        [49, 38, 47, 53, 52, 38], [71, 38, 73, 53, 68, 38],
        [55, 70, 52, 94, 52, 114, 44, 122], [65, 70, 68, 94, 68, 114, 76, 122])
    ]
  },

  'colgado': {
    equipo: 'barra-fija', escena: 'ninguna', titulo: 'Elevación de piernas colgado', frente: true,
    posturas: [
      p([60, 44], [60, 54], [60, 88],
        [50, 58, 45, 39, 40, 21], [70, 58, 75, 39, 80, 21],
        [55, 88, 53, 108, 55, 126, 47, 130], [65, 88, 67, 108, 65, 126, 73, 130]),
      p([60, 44], [60, 54], [60, 86],
        [50, 58, 45, 39, 40, 21], [70, 58, 75, 39, 80, 21],
        [55, 86, 38, 76, 22, 70, 16, 78], [65, 86, 48, 74, 32, 68, 26, 76])
    ]
  },

  /* ---------------------------------------------------------- Pierna */

  'sentadilla': {
    equipo: 'barra-espalda', escena: 'suelo', titulo: 'Sentadilla',
    posturas: [
      p([58, 22], [55, 32], [54, 68],
        [55, 36, 45, 40, 39, 36], [51, 36, 41, 40, 35, 36],
        [54, 68, 56, 93, 55, 114, 65, 122], [50, 68, 52, 93, 51, 114, 61, 122]),
      p([62, 46], [58, 55], [44, 84],
        [57, 58, 47, 62, 41, 58], [53, 58, 43, 62, 37, 58],
        [44, 84, 68, 96, 55, 114, 65, 122], [40, 84, 64, 96, 51, 114, 61, 122])
    ]
  },

  'prensa': {
    equipo: 'plataforma', escena: 'ninguna', titulo: 'Prensa de piernas',
    posturas: [
      p([20, 70], [30, 74], [34, 92],
        [31, 78, 25, 88, 19, 97], [31, 81, 25, 91, 19, 100],
        [34, 92, 62, 82, 88, 72, 94, 80], [34, 95, 62, 85, 88, 75, 94, 83]),
      p([20, 70], [30, 74], [34, 92],
        [31, 78, 25, 88, 19, 97], [31, 81, 25, 91, 19, 100],
        [34, 92, 56, 60, 70, 84, 78, 90], [34, 95, 56, 63, 70, 87, 78, 93])
    ]
  },

  'peso-muerto': {
    equipo: 'barra', escena: 'suelo', titulo: 'Bisagra de cadera',
    posturas: [
      p([58, 22], [55, 32], [54, 68],
        [55, 36, 58, 52, 59, 68], [51, 36, 54, 52, 55, 68],
        [54, 68, 56, 93, 55, 114, 65, 122], [50, 68, 52, 93, 51, 114, 61, 122]),
      p([76, 46], [66, 52], [42, 64],
        [64, 57, 63, 76, 62, 94], [60, 59, 59, 78, 58, 96],
        [42, 64, 50, 92, 55, 114, 65, 122], [38, 64, 46, 92, 51, 114, 61, 122])
    ]
  },

  'zancada': {
    equipo: 'mancuernas', escena: 'suelo', titulo: 'Zancada',
    posturas: [
      p([58, 22], [55, 32], [54, 68],
        [55, 36, 58, 52, 59, 68], [51, 36, 54, 52, 55, 68],
        [54, 68, 56, 93, 55, 114, 65, 122], [50, 68, 52, 93, 51, 114, 61, 122]),
      p([58, 40], [55, 50], [54, 84],
        [55, 54, 58, 70, 59, 86], [51, 54, 54, 70, 55, 86],
        [54, 84, 78, 92, 78, 114, 88, 122], [50, 84, 32, 104, 22, 116, 14, 110])
    ]
  },

  'femoral': {
    equipo: 'maquina', escena: 'ninguna', titulo: 'Curl femoral',
    posturas: [
      p([20, 76], [30, 80], [62, 86],
        [33, 84, 27, 96, 21, 106], [33, 87, 27, 99, 21, 109],
        [62, 86, 82, 88, 100, 90, 108, 84], [62, 89, 82, 91, 100, 93, 108, 87]),
      p([20, 76], [30, 80], [62, 86],
        [33, 84, 27, 96, 21, 106], [33, 87, 27, 99, 21, 109],
        [62, 86, 82, 88, 82, 58, 74, 52], [62, 89, 82, 91, 78, 61, 70, 55])
    ]
  },

  'extension-cuadriceps': {
    equipo: 'maquina', escena: 'ninguna', titulo: 'Extensión de cuádriceps',
    posturas: [
      p([40, 32], [43, 42], [46, 78],
        [43, 46, 37, 58, 33, 70], [39, 46, 33, 58, 29, 70],
        [46, 78, 74, 80, 74, 108, 84, 112], [42, 78, 70, 80, 70, 108, 80, 112]),
      p([40, 32], [43, 42], [46, 78],
        [43, 46, 37, 58, 33, 70], [39, 46, 33, 58, 29, 70],
        [46, 78, 74, 80, 100, 72, 108, 76], [42, 78, 70, 80, 96, 72, 104, 76])
    ]
  },

  'gemelos': {
    equipo: 'ninguno', escena: 'suelo', titulo: 'Elevación de gemelos',
    posturas: [
      p([58, 24], [55, 34], [54, 70],
        [55, 38, 58, 54, 59, 70], [51, 38, 54, 54, 55, 70],
        [54, 70, 56, 94, 55, 114, 65, 122], [50, 70, 52, 94, 51, 114, 61, 122]),
      p([58, 14], [55, 24], [54, 60],
        [55, 28, 58, 44, 59, 60], [51, 28, 54, 44, 55, 60],
        [54, 60, 56, 86, 57, 108, 65, 122], [50, 60, 52, 86, 53, 108, 61, 122])
    ]
  },

  'hip-thrust': {
    equipo: 'barra-cadera', escena: 'banco-alto', titulo: 'Hip thrust',
    posturas: [
      p([22, 58], [32, 62], [62, 100],
        [34, 66, 28, 76, 22, 85], [34, 69, 28, 79, 22, 88],
        [62, 100, 84, 104, 84, 114, 94, 122], [62, 103, 81, 107, 81, 114, 91, 122]),
      p([22, 58], [32, 62], [62, 76],
        [34, 66, 28, 76, 22, 85], [34, 69, 28, 79, 22, 88],
        [62, 76, 84, 92, 84, 114, 94, 122], [62, 79, 81, 95, 81, 114, 91, 122])
    ]
  },

  /* ----------------------------------------------------------- Core */

  'plancha': {
    equipo: 'ninguno', escena: 'suelo', titulo: 'Plancha',
    posturas: [
      p([22, 82], [32, 85], [66, 96],
        [35, 89, 36, 112, 20, 116], [35, 92, 36, 115, 20, 119],
        [66, 96, 86, 106, 102, 116, 108, 122], [66, 99, 86, 109, 102, 119, 108, 122]),
      p([22, 85], [32, 88], [66, 98],
        [35, 92, 36, 113, 20, 116], [35, 95, 36, 116, 20, 119],
        [66, 98, 86, 108, 102, 117, 108, 122], [66, 101, 86, 111, 102, 120, 108, 122])
    ]
  },

  'crunch': {
    equipo: 'ninguno', escena: 'suelo', titulo: 'Crunch abdominal',
    posturas: [
      p([20, 104], [30, 105], [62, 110],
        [33, 107, 25, 100, 19, 95], [33, 110, 25, 103, 19, 98],
        [62, 110, 82, 94, 88, 116, 97, 120], [62, 113, 79, 97, 85, 116, 94, 120]),
      p([30, 84], [38, 91], [62, 110],
        [41, 95, 33, 88, 27, 83], [41, 98, 33, 91, 27, 86],
        [62, 110, 82, 94, 88, 116, 97, 120], [62, 113, 79, 97, 85, 116, 94, 120])
    ]
  },

  'burpee': {
    equipo: 'ninguno', escena: 'suelo', titulo: 'Burpee',
    posturas: [
      p([58, 20], [55, 30], [54, 66],
        [55, 34, 56, 20, 57, 8], [51, 34, 52, 20, 53, 8],
        [54, 66, 56, 92, 55, 114, 65, 122], [50, 66, 52, 92, 51, 114, 61, 122]),
      p([44, 70], [50, 78], [60, 94],
        [50, 81, 44, 98, 38, 115], [50, 84, 44, 101, 38, 118],
        [60, 94, 74, 102, 68, 116, 78, 122], [56, 94, 70, 102, 64, 116, 74, 122]),
      p([22, 86], [32, 89], [66, 99],
        [35, 93, 36, 105, 37, 117], [35, 96, 36, 108, 37, 120],
        [66, 99, 86, 108, 102, 117, 108, 122], [66, 102, 86, 111, 102, 120, 108, 122])
    ]
  }
};

/* ------------------------------------------- Qué ejercicio usa qué dibujo */

const POR_EJERCICIO = {
  p1: 'banca', p2: 'banca', p3: 'banca',
  p4: 'press-alto', p5: 'press-alto',
  p6: 'lateral',
  p7: 'fondos',
  p8: 'triceps-polea',
  p9: 'triceps-alto',
  p10: 'flexion',
  t1: 'dominada',
  t2: 'jalon', t5: 'jalon', t6: 'jalon',
  t3: 'remo', t4: 'remo',
  t7: 'curl', t8: 'curl', t9: 'curl',
  l1: 'sentadilla', x5: 'sentadilla',
  l2: 'prensa',
  l3: 'peso-muerto', l4: 'peso-muerto',
  l5: 'zancada', l6: 'zancada',
  l7: 'femoral',
  l8: 'extension-cuadriceps',
  l9: 'gemelos',
  l10: 'hip-thrust',
  x1: 'plancha',
  x2: 'crunch',
  x3: 'colgado',
  x4: 'burpee'
};

/** Qué dibujo le toca a un ejercicio. `null` si no hay ninguno. */
export function patronDe(idEjercicio) {
  return POR_EJERCICIO[idEjercicio] || null;
}

/** ¿Tenemos dibujo para este ejercicio? */
export function hayMuneco(idEjercicio) {
  return !!POR_EJERCICIO[idEjercicio];
}

/* ------------------------------------------------------------- Dibujo */

function nodo(tag, attrs) {
  const n = document.createElementNS(NS, tag);
  Object.keys(attrs || {}).forEach((k) => n.setAttribute(k, attrs[k]));
  return n;
}

/** Interpola dos posturas. t va de 0 a 1. */
function entre(a, b, t) {
  const mezcla = (x, y) => x + (y - x) * t;
  const lista = (la, lb) => la.map((v, i) => mezcla(v, lb[i]));
  return {
    cabeza: lista(a.cabeza, b.cabeza),
    cuello: lista(a.cuello, b.cuello),
    cadera: lista(a.cadera, b.cadera),
    brazos: a.brazos.map((br, i) => lista(br, b.brazos[i])),
    piernas: a.piernas.map((pi, i) => lista(pi, b.piernas[i]))
  };
}

/** Suaviza el movimiento: arranca y frena despacio, como un cuerpo de verdad. */
function suave(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

export function muneco(idEjercicio, opciones) {
  const op = opciones || {};
  const clave = patronDe(idEjercicio);
  if (!clave) return null;
  const mov = MOVIMIENTOS[clave];

  const svg = nodo('svg', {
    viewBox: '0 0 ' + ANCHO + ' ' + ALTO,
    class: 'muneco',
    role: 'img',
    'aria-label': 'Dibujo animado: ' + mov.titulo
  });

  /* Escena (suelo, banco…) detrás del muñeco. */
  const escena = nodo('g', { class: 'muneco-escena' });
  svg.appendChild(escena);
  pintarEscena(escena, mov);

  /* El muñeco. Un grupo por parte para poder moverlas. */
  const lejos = nodo('g', { class: 'muneco-lejos' });
  const cerca = nodo('g', { class: 'muneco-cerca' });
  const equipo = nodo('g', { class: 'muneco-equipo' });
  svg.appendChild(lejos);
  svg.appendChild(cerca);
  svg.appendChild(equipo);

  const piezas = {
    lejosBrazo: hueso(lejos), lejosPierna: hueso(lejos),
    tronco: hueso(cerca), brazo: hueso(cerca), pierna: hueso(cerca),
    cabeza: nodo('circle', { r: 8, class: 'muneco-cabeza' })
  };
  cerca.appendChild(piezas.cabeza);

  const barra = nodo('line', { class: 'muneco-barra' });
  const peso1 = nodo('circle', { r: 5, class: 'muneco-peso' });
  const peso2 = nodo('circle', { r: 5, class: 'muneco-peso' });

  function aplicar(post) {
    const b1 = post.brazos[0], b2 = post.brazos[1];
    const g1 = post.piernas[0], g2 = post.piernas[1];

    piezas.tronco.setAttribute('d',
      'M' + post.cuello[0] + ' ' + post.cuello[1] + 'L' + post.cadera[0] + ' ' + post.cadera[1]);
    piezas.brazo.setAttribute('d', cadena(b1));
    piezas.pierna.setAttribute('d', cadena(g1));
    piezas.lejosBrazo.setAttribute('d', cadena(b2));
    piezas.lejosPierna.setAttribute('d', cadena(g2));
    piezas.cabeza.setAttribute('cx', post.cabeza[0]);
    piezas.cabeza.setAttribute('cy', post.cabeza[1]);

    pintarEquipo(equipo, barra, peso1, peso2, mov, post);
  }

  /* -------- Animación. Se para cuando no se ve y si pides menos movimiento. */

  const quieto = window.matchMedia
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const posturas = mov.posturas;
  const duracion = op.duracion || 2600;   // ida y vuelta completas

  if (quieto) {
    aplicar(posturas[posturas.length - 1]);
    return svg;
  }

  let inicio = null;
  let corriendo = true;
  let hilo = null;

  function paso(ahora) {
    if (!corriendo) return;
    if (inicio === null) inicio = ahora;
    /* ciclo de 0 a 1 y vuelta a 0 */
    const vuelta = ((ahora - inicio) % duracion) / duracion;
    const ida = vuelta < 0.5 ? vuelta * 2 : (1 - vuelta) * 2;

    /* Reparte el recorrido entre las posturas que haya (2 o 3). */
    const tramos = posturas.length - 1;
    const escalado = suave(ida) * tramos;
    const i = Math.min(Math.floor(escalado), tramos - 1);
    aplicar(entre(posturas[i], posturas[i + 1], escalado - i));

    hilo = requestAnimationFrame(paso);
  }

  aplicar(posturas[0]);
  hilo = requestAnimationFrame(paso);

  /* Si el navegador lo soporta, no gastamos batería con lo que no se ve. */
  if (typeof IntersectionObserver !== 'undefined') {
    const ojo = new IntersectionObserver((entradas) => {
      entradas.forEach((e) => {
        if (e.isIntersecting && !corriendo) {
          corriendo = true; inicio = null; hilo = requestAnimationFrame(paso);
        } else if (!e.isIntersecting && corriendo) {
          corriendo = false; if (hilo) cancelAnimationFrame(hilo);
        }
      });
    });
    ojo.observe(svg);
  }

  /* Para poder pararlo desde fuera si hiciera falta. */
  svg.detener = () => { corriendo = false; if (hilo) cancelAnimationFrame(hilo); };

  return svg;
}

function hueso(padre) {
  const n = nodo('path', { class: 'muneco-hueso', fill: 'none' });
  padre.appendChild(n);
  return n;
}

/** Convierte [x1,y1,x2,y2,…] en una línea de los puntos que hagan falta.
 *  Las piernas llevan cuatro (cadera, rodilla, tobillo, punta del pie): el pie
 *  es lo que hace que un monigote de perfil se lea como una persona. */
function cadena(v) {
  let d = 'M' + v[0] + ' ' + v[1];
  for (let i = 2; i < v.length; i += 2) d += 'L' + v[i] + ' ' + v[i + 1];
  return d;
}

function pintarEscena(g, mov) {
  if (mov.escena === 'suelo') {
    g.appendChild(nodo('line', { x1: 8, y1: SUELO, x2: 112, y2: SUELO, class: 'muneco-suelo' }));
  } else if (mov.escena === 'banco') {
    g.appendChild(nodo('rect', { x: 26, y: 80, width: 58, height: 6, rx: 3, class: 'muneco-mueble' }));
    g.appendChild(nodo('line', { x1: 8, y1: SUELO, x2: 112, y2: SUELO, class: 'muneco-suelo' }));
  } else if (mov.escena === 'banco-alto') {
    g.appendChild(nodo('rect', { x: 14, y: 66, width: 34, height: 6, rx: 3, class: 'muneco-mueble' }));
    g.appendChild(nodo('line', { x1: 8, y1: SUELO, x2: 112, y2: SUELO, class: 'muneco-suelo' }));
  }
}

function pintarEquipo(g, barra, peso1, peso2, mov, post) {
  const manoCerca = [post.brazos[0][4], post.brazos[0][5]];
  const manoLejos = [post.brazos[1][4], post.brazos[1][5]];
  const e = mov.equipo;

  if (e === 'ninguno') return;

  if (g.childNodes.length === 0) {
    if (e === 'barra' || e === 'barra-manos' || e === 'barra-espalda' ||
        e === 'barra-cadera' || e === 'barra-fija' || e === 'polea-alta' ||
        e === 'polea-alta-dos' || e === 'paralelas' || e === 'mancuerna-dos-manos' ||
        e === 'plataforma' || e === 'maquina') {
      g.appendChild(barra);
    }
    if (e === 'mancuernas') { g.appendChild(peso1); g.appendChild(peso2); }
  }

  function linea(x1, y1, x2, y2) {
    barra.setAttribute('x1', x1); barra.setAttribute('y1', y1);
    barra.setAttribute('x2', x2); barra.setAttribute('y2', y2);
  }

  if (e === 'barra') {
    /* barra horizontal que pasa por la mano, vista de perfil */
    linea(manoCerca[0] - 16, manoCerca[1], manoCerca[0] + 16, manoCerca[1]);
  } else if (e === 'barra-manos' || e === 'polea-alta-dos') {
    linea(manoLejos[0], manoLejos[1], manoCerca[0], manoCerca[1]);
  } else if (e === 'barra-espalda') {
    linea(post.cuello[0] - 22, post.cuello[1] + 5, post.cuello[0] + 22, post.cuello[1] + 5);
  } else if (e === 'barra-cadera') {
    linea(post.cadera[0] - 14, post.cadera[1] - 4, post.cadera[0] + 14, post.cadera[1] - 4);
  } else if (e === 'barra-fija') {
    linea(26, 18, 94, 18);
  } else if (e === 'polea-alta') {
    linea(manoCerca[0], 10, manoCerca[0], manoCerca[1]);
  } else if (e === 'paralelas') {
    linea(34, 72, 78, 72);
  } else if (e === 'mancuerna-dos-manos') {
    linea(manoCerca[0] - 7, manoCerca[1], manoCerca[0] + 7, manoCerca[1]);
  } else if (e === 'plataforma') {
    const pieX = post.piernas[0][4], pieY = post.piernas[0][5];
    linea(pieX + 4, pieY - 16, pieX + 4, pieY + 16);
  } else if (e === 'maquina') {
    const pieX = post.piernas[0][4], pieY = post.piernas[0][5];
    linea(pieX - 10, pieY, pieX + 10, pieY);
  } else if (e === 'mancuernas') {
    peso1.setAttribute('cx', manoCerca[0]); peso1.setAttribute('cy', manoCerca[1]);
    peso2.setAttribute('cx', manoLejos[0]); peso2.setAttribute('cy', manoLejos[1]);
  }
}
