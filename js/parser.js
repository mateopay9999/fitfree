/* Entiende frases como "3 huevos, 2 tostadas con mantequilla y un plátano".
 *
 * No usa inteligencia artificial ni internet: son reglas. Por eso es gratis,
 * instantáneo y funciona sin conexión. A cambio, acierta menos, así que SIEMPRE
 * te enseña lo que ha entendido para que lo corrijas antes de guardar.
 */

import { buscarLocal, nutrientes, normalizar } from './alimentos.js';

const NUMEROS = {
  'un': 1, 'una': 1, 'uno': 1, 'medio': 0.5, 'media': 0.5,
  'dos': 2, 'tres': 3, 'cuatro': 4, 'cinco': 5, 'seis': 6,
  'siete': 7, 'ocho': 8, 'nueve': 9, 'diez': 10, 'doce': 12
};

const UNIDADES = [
  { palabras: ['g', 'gr', 'gramo', 'gramos'], unidad: 'g' },
  { palabras: ['kg', 'kilo', 'kilos'], unidad: 'g', factor: 1000 },
  { palabras: ['ml', 'mililitro', 'mililitros'], unidad: 'ml' },
  { palabras: ['l', 'litro', 'litros'], unidad: 'ml', factor: 1000 },
  { palabras: ['cucharada', 'cucharadas'], unidad: 'g', factor: 15 },
  { palabras: ['cucharadita', 'cucharaditas'], unidad: 'g', factor: 5 },
  { palabras: ['vaso', 'vasos'], unidad: 'ml', factor: 200 },
  { palabras: ['taza', 'tazas'], unidad: 'ml', factor: 240 },
  { palabras: ['loncha', 'lonchas', 'rebanada', 'rebanadas', 'rodaja', 'rodajas',
    'unidad', 'unidades', 'pieza', 'piezas', 'filete', 'filetes', 'puñado'], unidad: 'racion' }
];

/* Las palabras de arriba se comparan contra texto ya limpio (sin tildes y sin ñ),
 * así que hay que limpiarlas también: si no, "puñado" nunca casaría con "punado". */
UNIDADES.forEach((u) => { u.palabras = u.palabras.map(limpiar); });

/* Palabras que no aportan nada al nombre del alimento. */
const RUIDO = ['de', 'del', 'la', 'el', 'los', 'las', 'con', 'sin', 'y', 'e', 'a', 'al',
  'me', 'he', 'comido', 'comi', 'tomado', 'tome', 'desayunado', 'cenado', 'almorzado',
  'para', 'un', 'una', 'poco', 'algo'];

function limpiar(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/** Corta la frase en trozos: por comas, por "y", y por saltos de línea. */
function trocear(texto) {
  return limpiar(texto)
    .replace(/\+/g, ',')
    .split(/,|\n|\.| y | e | mas | con /)
    .map((t) => t.trim())
    .filter((t) => t.length > 2);
}

function quitarRuido(palabras) {
  return palabras.filter((p) => RUIDO.indexOf(p) === -1);
}

/* Arranques típicos de frase que hay que quitar ANTES de buscar el número:
 * en "me he comido medio aguacate", el "medio" no es la primera palabra. */
const PREFIJOS = ['me', 'he', 'hoy', 'ayer', 'comido', 'comi', 'tomado', 'tome', 'bebido',
  'desayunado', 'cenado', 'almorzado', 'merendado', 'tambien', 'ademas', 'luego', 'despues'];

/** Analiza un trozo: saca cantidad, unidad y nombre. */
function analizarTrozo(trozo) {
  let palabras = trozo.split(/\s+/).filter(Boolean);
  let cantidad = null;
  let unidad = null;
  let factor = 1;

  while (palabras.length && PREFIJOS.indexOf(palabras[0]) !== -1) palabras.shift();

  // Número al principio: "3 huevos", "150 g de pollo", "dos platanos"
  const primera = palabras[0];
  const comoNumero = parseFloat(String(primera).replace(',', '.'));
  if (!isNaN(comoNumero)) {
    cantidad = comoNumero;
    palabras = palabras.slice(1);
  } else if (NUMEROS[primera] != null) {
    cantidad = NUMEROS[primera];
    palabras = palabras.slice(1);
  }

  // ¿La siguiente palabra es una unidad?
  if (palabras.length) {
    const u = UNIDADES.find((x) => x.palabras.indexOf(palabras[0]) !== -1);
    if (u) {
      unidad = u.unidad;
      factor = u.factor || 1;
      palabras = palabras.slice(1);
    }
  }

  const nombre = quitarRuido(palabras).join(' ').trim();
  return { cantidad: cantidad, unidad: unidad, factor: factor, nombre: nombre, original: trozo };
}

/**
 * Convierte una frase en una lista de propuestas.
 * Cada propuesta lleva su confianza para que se vea qué es seguro y qué no.
 */
export function analizar(texto) {
  return trocear(texto).map((trozo) => {
    const t = analizarTrozo(trozo);
    if (!t.nombre) return null;

    const candidatos = buscarLocal(t.nombre);
    const alimento = candidatos[0] || null;

    if (!alimento) {
      return {
        original: t.original,
        texto: t.nombre,
        alimento: null,
        confianza: 0,
        gramos: 0,
        candidatos: []
      };
    }

    // Cuántos gramos son
    let gramos;
    let asumido = null;
    const racion = alimento.r && alimento.r[0] ? alimento.r[0][1] : null;

    if (t.unidad === 'g' || t.unidad === 'ml') {
      gramos = (t.cantidad || 100) * t.factor;
    } else if (t.unidad === 'racion' || (t.cantidad != null && racion)) {
      gramos = (t.cantidad || 1) * (racion || 100);
      if (!t.unidad) asumido = t.cantidad + ' × ' + alimento.r[0][0] + ' (' + racion + ' g)';
    } else if (t.cantidad != null) {
      gramos = t.cantidad * 100;
      asumido = 'sin unidad clara: he supuesto ' + t.cantidad + ' × 100 g';
    } else {
      gramos = racion || 100;
      asumido = 'sin cantidad: he supuesto ' + gramos + ' g';
    }

    // Confianza: cuánto se parece el nombre y cuánto hemos tenido que suponer.
    // Comparamos en singular a los dos lados, igual que la búsqueda.
    const nombreLimpio = normalizar(alimento.n);
    const buscado = normalizar(t.nombre);
    let confianza = 0.5;
    if (nombreLimpio === buscado) confianza = 0.95;
    else if (nombreLimpio.indexOf(buscado) === 0 || buscado.indexOf(nombreLimpio) === 0) confianza = 0.8;
    else if (nombreLimpio.indexOf(buscado) !== -1) confianza = 0.7;
    if (asumido) confianza -= 0.15;
    if (candidatos.length > 3) confianza -= 0.05;
    confianza = Math.max(0.15, Math.min(confianza, 0.98));

    return {
      original: t.original,
      texto: t.nombre,
      alimento: alimento,
      candidatos: candidatos.slice(0, 6),
      gramos: Math.round(gramos),
      asumido: asumido,
      confianza: confianza,
      nutrientes: nutrientes(alimento, gramos)
    };
  }).filter(Boolean);
}
