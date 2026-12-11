/* Almacén de datos de FitFree.
 *
 * Todo vive en el navegador (localStorage). No hay servidor, ni cuentas, ni nube.
 * Ventaja: es gratis, es instantáneo y funciona sin internet.
 * Precio: los datos viven en ESTE navegador → por eso existe "Exportar" en Más.
 */

const CLAVE = 'fitfree.v1';
const CLAVE_VIEJA = 'mateofit.v1';   // la app se llamaba MateoFit; ver leerCrudo()

const INICIAL = {
  version: 1,
  perfil: null,
  objetivos: null,
  dias: {},          // "2026-08-05": { comidas: {...}, agua: 0 }
  pesos: [],         // { dia, kg, grasa }
  medidas: [],       // { dia, sitio, cm }
  misAlimentos: [],
  recientes: [],     // ids de alimento, del más reciente al más antiguo
  favoritos: [],
  entrenos: [],
  cardio: [],
  misPlantillas: [],
  plan: null,        // { 1:'push', 2:'pull', ... } por día de la semana (0 = domingo)
  ajustes: {
    tema: 'auto', devolverKcalEjercicio: false, modoGuiado: true,
    chatIA: false,        // el chat con IA empieza apagado: nada sale del móvil sin decirlo tú
    chatIADatos: true     // al activarlo, si se manda el resumen de tus números
  }
};

export const COMIDAS = [
  { id: 'desayuno', nombre: 'Desayuno' },
  { id: 'almuerzo', nombre: 'Almuerzo' },
  { id: 'cena', nombre: 'Cena' },
  { id: 'snacks', nombre: 'Snacks' }
];

/* Al renombrar la app cambió la clave de localStorage. Si alguien tiene datos
 * guardados con el nombre viejo, los traemos a la clave nueva una sola vez.
 * Los dejamos también en la vieja: si algo saliera mal, siguen ahí. */
function leerCrudo() {
  const nuevo = localStorage.getItem(CLAVE);
  if (nuevo) return nuevo;

  const viejo = localStorage.getItem(CLAVE_VIEJA);
  if (viejo) {
    try { localStorage.setItem(CLAVE, viejo); } catch (e) { /* sin espacio: da igual, lo leemos igual */ }
    return viejo;
  }
  return null;
}

function cargar() {
  try {
    const crudo = leerCrudo();
    if (!crudo) return estructura(INICIAL);
    const datos = JSON.parse(crudo);

    // Rellenar claves que falten (por si guardaste con una versión anterior).
    const fusion = Object.assign({}, INICIAL, datos);

    // Ojo: Object.assign NO fusiona por dentro. Si mañana añado un ajuste nuevo,
    // a quien ya tenga datos guardados le llegaría sin él y saldría "undefined".
    // Por eso los objetos anidados se fusionan a mano.
    fusion.ajustes = Object.assign({}, INICIAL.ajustes, datos.ajustes || {});

    return estructura(fusion);
  } catch (e) {
    console.error('No se pudieron leer los datos guardados:', e);
    return estructura(INICIAL);
  }
}

function estructura(d) {
  return JSON.parse(JSON.stringify(d));
}

export const estado = cargar();

/* Quien quiera enterarse de que los datos han cambiado (p. ej. la nube, para
 * subirlos) se apunta aquí. datos.js no sabe nada de quién escucha. */
const oyentes = [];
export function cuandoCambie(fn) { oyentes.push(fn); }

function escribir() {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(estado));
  } catch (e) {
    console.error('No se pudo guardar:', e);
    alert('No se pudieron guardar los cambios. Puede que el almacenamiento del navegador esté lleno.\n\nExporta tus datos desde Más → Exportar.');
    return;
  }
  oyentes.forEach((fn) => { try { fn(); } catch (e) { console.error(e); } });
}

let pendiente = null;
export function guardar() {
  // Agrupamos las escrituras: si cambian diez cosas seguidas, se guarda una vez.
  if (pendiente) clearTimeout(pendiente);
  pendiente = setTimeout(escribir, 120);
}

/** Guarda ya, sin esperar. Para antes de cerrar o antes de sincronizar. */
export function guardarYa() {
  if (pendiente) { clearTimeout(pendiente); pendiente = null; }
  escribir();
}

/** Sustituye TODO el estado (lo usa la nube al bajar datos más nuevos).
 *  No avisa a los oyentes: lo que acaba de llegar de la nube no hay que
 *  volver a subirlo. */
export function reemplazar(nuevo) {
  const fusion = Object.assign({}, INICIAL, nuevo || {});
  fusion.ajustes = Object.assign({}, INICIAL.ajustes, (nuevo && nuevo.ajustes) || {});
  const limpio = estructura(fusion);

  Object.keys(estado).forEach((k) => { delete estado[k]; });
  Object.assign(estado, limpio);

  if (pendiente) { clearTimeout(pendiente); pendiente = null; }
  try {
    localStorage.setItem(CLAVE, JSON.stringify(estado));
  } catch (e) {
    console.error('No se pudo guardar lo que vino de la nube:', e);
  }
}

/* ------------------------------------------------------------------ Fechas */

export function hoyISO() {
  const d = new Date();
  return iso(d);
}

export function iso(d) {
  const p = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}

export function desdeISO(s) {
  const [a, m, d] = s.split('-').map(Number);
  return new Date(a, m - 1, d);
}

export function sumarDias(s, n) {
  const d = desdeISO(s);
  d.setDate(d.getDate() + n);
  return iso(d);
}

export function nombreDia(s) {
  const hoy = hoyISO();
  if (s === hoy) return 'Hoy';
  if (s === sumarDias(hoy, -1)) return 'Ayer';
  if (s === sumarDias(hoy, 1)) return 'Mañana';
  const d = desdeISO(s);
  const txt = d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'short' });
  return txt.charAt(0).toUpperCase() + txt.slice(1);
}

/* -------------------------------------------------------------------- Días */

export function dia(fecha) {
  if (!estado.dias[fecha]) {
    const comidas = {};
    COMIDAS.forEach((c) => { comidas[c.id] = []; });
    estado.dias[fecha] = { comidas: comidas, agua: 0 };
  }
  // Por si se añadió una comida nueva después de crear el día.
  COMIDAS.forEach((c) => {
    if (!estado.dias[fecha].comidas[c.id]) estado.dias[fecha].comidas[c.id] = [];
  });
  return estado.dias[fecha];
}

/** Suma de todo lo comido en un día. */
export function totales(fecha) {
  const d = estado.dias[fecha];
  const t = { kcal: 0, p: 0, c: 0, f: 0, fib: 0, az: 0, na: 0 };
  if (!d) return t;
  Object.values(d.comidas).forEach((lista) => {
    lista.forEach((e) => {
      t.kcal += e.kcal || 0;
      t.p += e.p || 0;
      t.c += e.c || 0;
      t.f += e.f || 0;
      t.fib += e.fib || 0;
      t.az += e.az || 0;
      t.na += e.na || 0;
    });
  });
  return t;
}

export function totalComida(fecha, comidaId) {
  const d = estado.dias[fecha];
  if (!d || !d.comidas[comidaId]) return 0;
  return d.comidas[comidaId].reduce((s, e) => s + (e.kcal || 0), 0);
}

/** Calorías estimadas quemadas en ejercicio ese día. */
export function kcalEjercicio(fecha) {
  let t = 0;
  estado.cardio.forEach((c) => { if (c.dia === fecha) t += c.kcal || 0; });
  return Math.round(t);
}

/* ------------------------------------------------------------------ Varios */

export function nuevoId() {
  return 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function anotarReciente(alimentoId) {
  if (!alimentoId) return;
  estado.recientes = estado.recientes.filter((x) => x !== alimentoId);
  estado.recientes.unshift(alimentoId);
  if (estado.recientes.length > 40) estado.recientes.length = 40;
}

export function esFavorito(id) {
  return estado.favoritos.indexOf(id) !== -1;
}

export function alternarFavorito(id) {
  const i = estado.favoritos.indexOf(id);
  if (i === -1) estado.favoritos.push(id); else estado.favoritos.splice(i, 1);
  guardar();
  return esFavorito(id);
}

/* -------------------------------------------------------- Plan de entreno */

/** Qué rutina toca en una fecha, según el plan semanal. null = descanso. */
export function rutinaDelDia(fecha) {
  if (!estado.plan) return null;
  return estado.plan[desdeISO(fecha).getDay()] || null;
}

/* -------------------------------------------------------- Peso y progreso */

export function pesoActual() {
  if (estado.pesos.length) {
    const ordenados = estado.pesos.slice().sort((a, b) => a.dia < b.dia ? 1 : -1);
    return ordenados[0].kg;
  }
  return estado.perfil ? estado.perfil.pesoKg : null;
}

export function registrarPeso(fecha, kg, grasa) {
  const existente = estado.pesos.find((p) => p.dia === fecha);
  if (existente) {
    existente.kg = kg;
    if (grasa != null) existente.grasa = grasa;
  } else {
    estado.pesos.push({ dia: fecha, kg: kg, grasa: grasa != null ? grasa : null });
  }
  estado.pesos.sort((a, b) => a.dia < b.dia ? -1 : 1);
  guardar();
}

/* ------------------------------------------------------- Exportar/importar */

export function exportarJSON() {
  return JSON.stringify(estado, null, 2);
}

export function importarJSON(texto) {
  const datos = JSON.parse(texto);
  if (typeof datos !== 'object' || datos === null) throw new Error('El archivo no contiene datos de FitFree.');
  if (!('dias' in datos) && !('perfil' in datos)) throw new Error('El archivo no parece un respaldo de FitFree.');
  const limpio = Object.assign({}, INICIAL, datos);
  Object.keys(limpio).forEach((k) => { estado[k] = limpio[k]; });
  guardar();
}

export function borrarTodo() {
  localStorage.removeItem(CLAVE);
}
