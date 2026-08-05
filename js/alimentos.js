/* Alimentos: base local + Open Food Facts.
 *
 * La base local son valores por 100 g de alimentos comunes en España, para que la
 * app sirva desde el primer segundo y sin internet. Son valores de referencia
 * redondeados: un plátano concreto nunca es exactamente igual a otro.
 *
 * Formato compacto para que ocupe poco:
 *   id, n=nombre, kcal, p=proteína, c=carbohidratos, f=grasa,
 *   fib=fibra, az=azúcar, na=sodio(mg), r=raciones [[nombre, gramos]]
 */

import { estado } from './datos.js';

export const BASE = [
  // Huevos y lácteos
  { id: 'a1', n: 'Huevo entero', kcal: 143, p: 12.6, c: 0.7, f: 9.5, r: [['huevo M', 55]] },
  { id: 'a2', n: 'Clara de huevo', kcal: 52, p: 11, c: 0.7, f: 0.2, r: [['clara', 33]] },
  { id: 'a3', n: 'Leche entera', kcal: 61, p: 3.2, c: 4.8, f: 3.3, az: 4.8, r: [['vaso', 200]] },
  { id: 'a4', n: 'Leche desnatada', kcal: 35, p: 3.4, c: 5, f: 0.2, az: 5, r: [['vaso', 200]] },
  { id: 'a5', n: 'Yogur natural', kcal: 61, p: 3.5, c: 4.7, f: 3.3, az: 4.7, r: [['unidad', 125]] },
  { id: 'a6', n: 'Yogur griego natural', kcal: 97, p: 9, c: 4, f: 5, r: [['unidad', 150]] },
  { id: 'a7', n: 'Queso fresco batido 0%', kcal: 47, p: 8, c: 4, f: 0.2, r: [['tarrina', 250]] },
  { id: 'a8', n: 'Queso curado', kcal: 390, p: 25, c: 1.4, f: 32, na: 700, r: [['loncha', 25]] },
  { id: 'a9', n: 'Queso mozzarella', kcal: 280, p: 22, c: 2.2, f: 22, na: 480 },
  { id: 'a10', n: 'Mantequilla', kcal: 717, p: 0.9, c: 0.1, f: 81, na: 11, r: [['porción', 10]] },
  { id: 'a11', n: 'Bebida de almendras sin azúcar', kcal: 13, p: 0.4, c: 0.3, f: 1.1, r: [['vaso', 200]] },

  // Carnes y pescados
  { id: 'b1', n: 'Pechuga de pollo', kcal: 120, p: 23, c: 0, f: 2.6, r: [['filete', 120]] },
  { id: 'b2', n: 'Muslo de pollo sin piel', kcal: 148, p: 20, c: 0, f: 7.4 },
  { id: 'b3', n: 'Pechuga de pavo', kcal: 104, p: 24, c: 0, f: 1, r: [['filete', 100]] },
  { id: 'b4', n: 'Ternera magra', kcal: 158, p: 22, c: 0, f: 7.5, r: [['filete', 150]] },
  { id: 'b5', n: 'Lomo de cerdo', kcal: 143, p: 21, c: 0, f: 6, r: [['filete', 120]] },
  { id: 'b6', n: 'Carne picada de ternera', kcal: 250, p: 26, c: 0, f: 17 },
  { id: 'b7', n: 'Jamón serrano', kcal: 241, p: 31, c: 0.3, f: 12, na: 1900, r: [['loncha', 20]] },
  { id: 'b8', n: 'Jamón cocido', kcal: 107, p: 18, c: 1.5, f: 3.2, na: 950, r: [['loncha', 25]] },
  { id: 'b9', n: 'Chorizo', kcal: 455, p: 24, c: 2, f: 38, na: 1600, r: [['rodaja', 15]] },
  { id: 'b10', n: 'Salmón', kcal: 208, p: 20, c: 0, f: 13, r: [['lomo', 130]] },
  { id: 'b11', n: 'Merluza', kcal: 71, p: 17, c: 0, f: 0.5, r: [['filete', 150]] },
  { id: 'b12', n: 'Atún al natural (lata)', kcal: 116, p: 26, c: 0, f: 1, na: 320, r: [['lata escurrida', 56]] },
  { id: 'b13', n: 'Atún en aceite (escurrido)', kcal: 186, p: 25, c: 0, f: 9, na: 350, r: [['lata escurrida', 56]] },
  { id: 'b14', n: 'Sardinas en aceite', kcal: 208, p: 24, c: 0, f: 11, na: 505, r: [['lata', 85]] },
  { id: 'b15', n: 'Gambas', kcal: 85, p: 20, c: 0, f: 0.5, na: 560 },
  { id: 'b16', n: 'Mejillones', kcal: 86, p: 12, c: 3.7, f: 2.2 },

  // Cereales, pan y pasta
  // Ojo: cocido y crudo NO son lo mismo. 100 g de arroz crudo son casi 3 veces
  // las calorías de 100 g de arroz cocido, porque el cocido lleva agua. Por eso
  // el cocido va primero: es lo que uno se sirve en el plato.
  { id: 'c2', n: 'Arroz blanco cocido', kcal: 130, p: 2.7, c: 28, f: 0.3, fib: 0.4 },
  { id: 'c1', n: 'Arroz crudo, en seco', kcal: 360, p: 7, c: 79, f: 0.6, fib: 1.3 },
  { id: 'c3', n: 'Arroz integral cocido', kcal: 111, p: 2.6, c: 23, f: 0.9, fib: 1.8 },
  { id: 'c5', n: 'Pasta cocida', kcal: 158, p: 5.8, c: 31, f: 0.9, fib: 1.8 },
  { id: 'c4', n: 'Pasta cruda, en seco', kcal: 371, p: 13, c: 75, f: 1.5, fib: 3.2 },
  { id: 'c6', n: 'Pan blanco', kcal: 265, p: 9, c: 49, f: 3.2, fib: 2.7, na: 490, r: [['rebanada', 30]] },
  { id: 'c7', n: 'Pan integral', kcal: 247, p: 10, c: 41, f: 3.4, fib: 7, na: 450, r: [['rebanada', 35]] },
  { id: 'c8', n: 'Pan de molde integral', kcal: 240, p: 9, c: 40, f: 4, fib: 6, na: 430, r: [['rebanada', 28]] },
  { id: 'c9', n: 'Copos de avena', kcal: 389, p: 17, c: 66, f: 7, fib: 10, r: [['taza', 80]] },
  { id: 'c10', n: 'Quinoa (cocida)', kcal: 120, p: 4.4, c: 21, f: 1.9, fib: 2.8 },
  { id: 'c11', n: 'Tortilla de trigo', kcal: 300, p: 8, c: 50, f: 8, na: 590, r: [['unidad', 40]] },
  { id: 'c12', n: 'Pan de pita', kcal: 275, p: 9, c: 55, f: 1.2, r: [['unidad', 60]] },
  { id: 'c13', n: 'Cereales de desayuno azucarados', kcal: 380, p: 7, c: 84, f: 1.5, az: 30, r: [['tazón', 40]] },
  { id: 'c14', n: 'Galletas María', kcal: 430, p: 7, c: 73, f: 12, az: 22, r: [['galleta', 8]] },
  { id: 'c15', n: 'Croissant', kcal: 406, p: 8.2, c: 46, f: 21, r: [['unidad', 60]] },
  { id: 'c16', n: 'Tostada de pan', kcal: 290, p: 9.5, c: 52, f: 3.5, fib: 3, na: 480, r: [['tostada', 25]] },
  { id: 'c17', n: 'Bocadillo de pan (barra)', kcal: 265, p: 9, c: 49, f: 3.2, fib: 2.7, na: 490, r: [['medio', 90]] },

  // Legumbres y proteína vegetal
  { id: 'd1', n: 'Lentejas (cocidas)', kcal: 116, p: 9, c: 20, f: 0.4, fib: 8 },
  { id: 'd2', n: 'Garbanzos (cocidos)', kcal: 164, p: 8.9, c: 27, f: 2.6, fib: 7.6 },
  { id: 'd3', n: 'Alubias blancas (cocidas)', kcal: 127, p: 8.7, c: 23, f: 0.5, fib: 6.4 },
  { id: 'd4', n: 'Tofu', kcal: 76, p: 8, c: 1.9, f: 4.8 },
  { id: 'd5', n: 'Seitán', kcal: 141, p: 24, c: 8, f: 2 },
  { id: 'd6', n: 'Hummus', kcal: 166, p: 7.9, c: 14, f: 9.6, fib: 6, r: [['cucharada', 30]] },
  { id: 'd7', n: 'Guisantes', kcal: 81, p: 5.4, c: 14, f: 0.4, fib: 5 },

  // Verduras
  { id: 'e1', n: 'Tomate', kcal: 18, p: 0.9, c: 3.9, f: 0.2, fib: 1.2, r: [['unidad', 120]] },
  { id: 'e2', n: 'Lechuga', kcal: 15, p: 1.4, c: 2.9, f: 0.2, fib: 1.3 },
  { id: 'e3', n: 'Cebolla', kcal: 40, p: 1.1, c: 9, f: 0.1, fib: 1.7 },
  { id: 'e4', n: 'Pimiento', kcal: 31, p: 1, c: 6, f: 0.3, fib: 2.1, r: [['unidad', 150]] },
  { id: 'e5', n: 'Brócoli', kcal: 34, p: 2.8, c: 7, f: 0.4, fib: 2.6 },
  { id: 'e6', n: 'Zanahoria', kcal: 41, p: 0.9, c: 10, f: 0.2, fib: 2.8, r: [['unidad', 70]] },
  { id: 'e7', n: 'Calabacín', kcal: 17, p: 1.2, c: 3.1, f: 0.3, fib: 1 },
  { id: 'e8', n: 'Espinacas', kcal: 23, p: 2.9, c: 3.6, f: 0.4, fib: 2.2 },
  { id: 'e9', n: 'Champiñones', kcal: 22, p: 3.1, c: 3.3, f: 0.3, fib: 1 },
  { id: 'e10', n: 'Patata (cocida)', kcal: 87, p: 2, c: 20, f: 0.1, fib: 1.8, r: [['unidad', 150]] },
  { id: 'e11', n: 'Patatas fritas', kcal: 312, p: 3.4, c: 41, f: 15, na: 210 },
  { id: 'e12', n: 'Boniato (cocido)', kcal: 90, p: 2, c: 21, f: 0.1, fib: 3.3 },
  { id: 'e13', n: 'Maíz dulce', kcal: 86, p: 3.3, c: 19, f: 1.2, fib: 2.7 },

  // Frutas
  { id: 'f1', n: 'Plátano', kcal: 89, p: 1.1, c: 23, f: 0.3, fib: 2.6, az: 12, r: [['unidad', 120]] },
  { id: 'f2', n: 'Manzana', kcal: 52, p: 0.3, c: 14, f: 0.2, fib: 2.4, az: 10, r: [['unidad', 180]] },
  { id: 'f3', n: 'Naranja', kcal: 47, p: 0.9, c: 12, f: 0.1, fib: 2.4, az: 9, r: [['unidad', 200]] },
  { id: 'f4', n: 'Pera', kcal: 57, p: 0.4, c: 15, f: 0.1, fib: 3.1, r: [['unidad', 180]] },
  { id: 'f5', n: 'Kiwi', kcal: 61, p: 1.1, c: 15, f: 0.5, fib: 3, r: [['unidad', 80]] },
  { id: 'f6', n: 'Fresas', kcal: 32, p: 0.7, c: 7.7, f: 0.3, fib: 2 },
  { id: 'f7', n: 'Arándanos', kcal: 57, p: 0.7, c: 14, f: 0.3, fib: 2.4 },
  { id: 'f8', n: 'Uvas', kcal: 69, p: 0.7, c: 18, f: 0.2, az: 16 },
  { id: 'f9', n: 'Sandía', kcal: 30, p: 0.6, c: 7.6, f: 0.2, az: 6 },
  { id: 'f10', n: 'Melón', kcal: 34, p: 0.8, c: 8, f: 0.2 },
  { id: 'f11', n: 'Piña', kcal: 50, p: 0.5, c: 13, f: 0.1, fib: 1.4 },
  { id: 'f12', n: 'Aguacate', kcal: 160, p: 2, c: 9, f: 15, fib: 7, r: [['medio', 100]] },
  { id: 'f13', n: 'Dátiles', kcal: 282, p: 2.5, c: 75, f: 0.4, fib: 8, r: [['unidad', 8]] },

  // Grasas y frutos secos
  { id: 'g1', n: 'Aceite de oliva', kcal: 884, p: 0, c: 0, f: 100, r: [['cucharada', 10]] },
  { id: 'g2', n: 'Almendras', kcal: 579, p: 21, c: 22, f: 50, fib: 12, r: [['puñado', 25]] },
  { id: 'g3', n: 'Nueces', kcal: 654, p: 15, c: 14, f: 65, fib: 6.7, r: [['puñado', 25]] },
  { id: 'g4', n: 'Cacahuetes', kcal: 567, p: 26, c: 16, f: 49, fib: 8.5, r: [['puñado', 25]] },
  { id: 'g5', n: 'Crema de cacahuete', kcal: 588, p: 25, c: 20, f: 50, r: [['cucharada', 16]] },
  { id: 'g6', n: 'Mayonesa', kcal: 680, p: 1, c: 1.3, f: 75, na: 500, r: [['cucharada', 15]] },

  // Otros
  { id: 'h1', n: 'Proteína en polvo (whey)', kcal: 380, p: 78, c: 8, f: 6, r: [['cazo', 30]] },
  { id: 'h2', n: 'Chocolate negro 70%', kcal: 598, p: 7.8, c: 46, f: 43, az: 24, r: [['onza', 10]] },
  { id: 'h3', n: 'Chocolate con leche', kcal: 535, p: 7.6, c: 59, f: 30, az: 52, r: [['onza', 10]] },
  { id: 'h4', n: 'Miel', kcal: 304, p: 0.3, c: 82, f: 0, az: 82, r: [['cucharada', 20]] },
  { id: 'h5', n: 'Azúcar', kcal: 400, p: 0, c: 100, f: 0, az: 100, r: [['cucharadita', 5]] },
  { id: 'h6', n: 'Kétchup', kcal: 112, p: 1.2, c: 26, f: 0.1, az: 22, na: 900, r: [['cucharada', 15]] },
  { id: 'h7', n: 'Pizza margarita', kcal: 266, p: 11, c: 33, f: 10, na: 600, r: [['porción', 100]] },
  { id: 'h8', n: 'Café solo', kcal: 2, p: 0.1, c: 0, f: 0, r: [['taza', 60]] },
  { id: 'h9', n: 'Zumo de naranja', kcal: 45, p: 0.7, c: 10, f: 0.2, az: 8, r: [['vaso', 200]] },
  { id: 'h10', n: 'Refresco de cola', kcal: 42, p: 0, c: 10.6, f: 0, az: 10.6, r: [['lata', 330]] },
  { id: 'h11', n: 'Refresco zero', kcal: 0.3, p: 0, c: 0, f: 0, r: [['lata', 330]] },
  { id: 'h12', n: 'Cerveza', kcal: 43, p: 0.5, c: 3.6, f: 0, r: [['caña', 200]] },
  { id: 'h13', n: 'Vino tinto', kcal: 85, p: 0.1, c: 2.6, f: 0, r: [['copa', 150]] }
];

/* ------------------------------------------------------------------ Búsqueda */

function limpiar(s) {
  // Quita las tildes: así "platano" encuentra "plátano".
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/* Quita el plural: "huevos" → "huevo", "almendras" → "almendra".
 * Sin esto, escribir "3 huevos" no encontraría "Huevo entero", que es
 * exactamente como habla la gente. */
function raiz(palabra) {
  if (palabra.length > 4 && palabra.slice(-2) === 'es') return palabra.slice(0, -2);
  if (palabra.length > 3 && palabra.slice(-1) === 's') return palabra.slice(0, -1);
  return palabra;
}

/** Texto en minúsculas, sin tildes y en singular. Se usa a los dos lados de la búsqueda. */
export function normalizar(s) {
  return limpiar(s).split(/\s+/).map(raiz).join(' ');
}

/** Todos los alimentos disponibles sin internet: los de la base y los tuyos. */
export function todosLocales() {
  return BASE.concat(estado.misAlimentos);
}

export function porId(id) {
  return todosLocales().find((a) => a.id === id) || null;
}

/** Busca en la base local. Ordena por lo que empieza igual primero. */
export function buscarLocal(texto) {
  const q = normalizar(texto).trim();
  if (!q) return [];
  const palabras = q.split(/\s+/);
  const puntuar = (a) => {
    const nombre = normalizar(a.n + ' ' + (a.m || ''));
    if (!palabras.every((p) => nombre.indexOf(p) !== -1)) return -1;
    if (nombre.indexOf(q) === 0) return 3;
    if (nombre.indexOf(' ' + q) !== -1) return 2;
    return 1;
  };
  const estrictos = todosLocales()
    .map((a) => ({ a: a, s: puntuar(a) }))
    .filter((x) => x.s > 0)
    .sort((x, y) => y.s - x.s || x.a.n.length - y.a.n.length)
    .map((x) => x.a);

  if (estrictos.length) return estrictos.slice(0, 30);

  // Segunda pasada, más blanda: basta con que coincida alguna palabra larga.
  // Así "huevos revueltos" encuentra "Huevo entero" y "ensalada de tomate"
  // encuentra "Tomate", en vez de no devolver nada.
  const largas = palabras.filter((p) => p.length >= 4);
  if (!largas.length) return [];

  return todosLocales()
    .map((a) => {
      const nombre = normalizar(a.n + ' ' + (a.m || ''));
      const aciertos = largas.filter((p) => nombre.indexOf(p) !== -1).length;
      return { a: a, s: aciertos };
    })
    .filter((x) => x.s > 0)
    .sort((x, y) => y.s - x.s || x.a.n.length - y.a.n.length)
    .map((x) => x.a)
    .slice(0, 15);
}

/* --------------------------------------------------------- Open Food Facts */

/* Open Food Facts es una base de datos abierta y colaborativa de productos
 * envasados. Es gratis, no necesita clave y permite consultarla desde el
 * navegador. Si no hay internet, simplemente no aparece nada de aquí. */

const OFF = 'https://world.openfoodfacts.org';

function desdeOFF(prod) {
  const n = prod.nutriments || {};
  const kcal = n['energy-kcal_100g'];
  if (kcal == null) return null;                       // sin calorías no sirve
  const nombre = prod.product_name || prod.generic_name;
  if (!nombre) return null;

  const raciones = [];
  const rg = Number(prod.serving_quantity);
  if (rg > 0) raciones.push([prod.serving_size || 'ración', rg]);

  return {
    id: 'off:' + prod.code,
    n: String(nombre).trim().slice(0, 80),
    m: prod.brands ? String(prod.brands).split(',')[0].trim().slice(0, 40) : null,
    kcal: Math.round(kcal * 10) / 10,
    p: +(n.proteins_100g || 0),
    c: +(n.carbohydrates_100g || 0),
    f: +(n.fat_100g || 0),
    fib: n.fiber_100g != null ? +n.fiber_100g : undefined,
    az: n.sugars_100g != null ? +n.sugars_100g : undefined,
    na: n.sodium_100g != null ? Math.round(n.sodium_100g * 1000) : undefined,
    codigo: prod.code,
    origen: 'off',
    r: raciones.length ? raciones : undefined
  };
}

const CAMPOS = 'code,product_name,generic_name,brands,nutriments,serving_quantity,serving_size';

/** Busca productos envasados por nombre. Devuelve [] si no hay internet. */
export async function buscarOFF(texto) {
  const url = OFF + '/cgi/search.pl?search_terms=' + encodeURIComponent(texto) +
    '&search_simple=1&action=process&json=1&page_size=20&fields=' + CAMPOS;
  const ctrl = new AbortController();
  const corte = setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error('respuesta ' + res.status);
    const datos = await res.json();
    return (datos.products || []).map(desdeOFF).filter(Boolean);
  } catch (e) {
    return [];
  } finally {
    clearTimeout(corte);
  }
}

/** Busca un producto por su código de barras. Devuelve null si no existe. */
export async function porCodigoBarras(codigo) {
  const url = OFF + '/api/v2/product/' + encodeURIComponent(codigo) + '.json?fields=' + CAMPOS;
  const res = await fetch(url);
  if (!res.ok) return null;
  const datos = await res.json();
  if (datos.status !== 1 || !datos.product) return null;
  return desdeOFF(datos.product);
}

/* ------------------------------------------------------------- Porciones */

/** Calcula los nutrientes de X gramos de un alimento. */
export function nutrientes(alimento, gramos) {
  const k = gramos / 100;
  return {
    kcal: (alimento.kcal || 0) * k,
    p: (alimento.p || 0) * k,
    c: (alimento.c || 0) * k,
    f: (alimento.f || 0) * k,
    fib: (alimento.fib || 0) * k,
    az: (alimento.az || 0) * k,
    na: (alimento.na || 0) * k
  };
}

/** Unidades disponibles para un alimento, con sus gramos equivalentes. */
export function unidades(alimento) {
  const lista = [{ id: 'g', nombre: 'gramos', gramos: 1 }];
  (alimento.r || []).forEach((r, i) => {
    lista.push({ id: 'r' + i, nombre: r[0], gramos: r[1] });
  });
  lista.push({ id: 'ml', nombre: 'ml', gramos: 1 });
  return lista;
}
