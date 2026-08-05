/* Cálculos de MateoFit.
 *
 * Funciones puras: entran números, salen números. No tocan la pantalla ni los
 * datos guardados. Así son fáciles de comprobar y siempre dan el mismo resultado.
 *
 * IMPORTANTE: todo esto son ESTIMACIONES basadas en fórmulas de población.
 * Tu cuerpo real puede desviarse un 10-15%. Se ajusta viendo qué pasa en la báscula.
 */

/** Multiplicadores de actividad. */
export const ACTIVIDADES = [
  { id: 'sedentario', nombre: 'Sedentario', desc: 'Trabajo sentado, poco movimiento', factor: 1.2 },
  { id: 'ligero', nombre: 'Ligero', desc: 'Entreno 1-3 días por semana', factor: 1.375 },
  { id: 'moderado', nombre: 'Moderado', desc: 'Entreno 3-5 días por semana', factor: 1.55 },
  { id: 'alto', nombre: 'Alto', desc: 'Entreno 6-7 días por semana', factor: 1.725 },
  { id: 'muy_alto', nombre: 'Muy alto', desc: 'Entreno duro + trabajo físico', factor: 1.9 }
];

export const METAS = [
  { id: 'perder', nombre: 'Perder grasa', desc: 'Déficit de calorías' },
  { id: 'mantener', nombre: 'Mantener', desc: 'Estable, mejorar composición' },
  { id: 'ganar', nombre: 'Ganar músculo', desc: 'Superávit controlado' },
  { id: 'recomp', nombre: 'Recomposición', desc: 'Perder grasa y ganar músculo a la vez' }
];

/** Kilocalorías que tiene aproximadamente un kilo de grasa corporal. */
const KCAL_POR_KG = 7700;

/**
 * Metabolismo basal (Mifflin-St Jeor): lo que gastas estando tumbado todo el día.
 * Es la fórmula estándar actual para población general.
 */
export function tmb(sexo, kg, cm, edad) {
  const base = 10 * kg + 6.25 * cm - 5 * edad;
  return sexo === 'hombre' ? base + 5 : base - 161;
}

/** Gasto total diario: el basal por el multiplicador de actividad. */
export function gastoTotal(tmbValor, actividadId) {
  const a = ACTIVIDADES.find((x) => x.id === actividadId) || ACTIVIDADES[1];
  return tmbValor * a.factor;
}

/**
 * Ajuste según la meta y el ritmo deseado (kg por semana).
 * 0.5 kg/semana ≈ 550 kcal/día de diferencia.
 */
export function ajustePorMeta(meta, ritmoKgSemana) {
  const ritmo = Math.abs(ritmoKgSemana || 0);
  const diario = (ritmo * KCAL_POR_KG) / 7;
  if (meta === 'perder') return -diario;
  if (meta === 'ganar') return diario;
  if (meta === 'recomp') return -diario * 0.4; // déficit suave
  return 0;
}

/** Suelo de seguridad. Por debajo de esto no se recomienda bajar sin supervisión. */
export function minimoSeguro(sexo) {
  return sexo === 'hombre' ? 1500 : 1200;
}

/**
 * Reparto de macros.
 * - Proteína por kg de peso: protege el músculo, sobre todo en déficit.
 * - Grasa: mínimo hormonal razonable, ~0,8 g/kg.
 * - Carbohidratos: lo que sobra. Son la gasolina del entrenamiento.
 */
export function macros(kcal, pesoKg, meta) {
  const gProtePorKg = meta === 'perder' || meta === 'recomp' ? 2.0 : 1.8;
  let prote = Math.round(pesoKg * gProtePorKg);
  let grasa = Math.round(pesoKg * 0.8);

  let restante = kcal - prote * 4 - grasa * 9;

  // Si no cuadra (calorías muy bajas), recortamos primero grasa y luego proteína.
  if (restante < 0) {
    grasa = Math.max(Math.round(pesoKg * 0.55), 1);
    restante = kcal - prote * 4 - grasa * 9;
  }
  if (restante < 0) {
    prote = Math.max(Math.round((kcal - grasa * 9) / 4 * 0.8), 1);
    restante = kcal - prote * 4 - grasa * 9;
  }

  const carbs = Math.max(Math.round(restante / 4), 0);
  return { prote: prote, carbs: carbs, grasa: grasa };
}

/** Objetivo de agua orientativo: 35 ml por kg. No es una recomendación médica. */
export function objetivoAgua(pesoKg) {
  return Math.round((pesoKg * 35) / 50) * 50;
}

/**
 * Calcula el plan completo a partir del perfil.
 * Devuelve también los avisos, porque el usuario merece saber cuándo algo es agresivo.
 */
export function calcularPlan(perfil) {
  const basal = tmb(perfil.sexo, perfil.pesoKg, perfil.alturaCm, perfil.edad);
  const gasto = gastoTotal(basal, perfil.actividad);
  const ajuste = ajustePorMeta(perfil.meta, perfil.ritmo);
  let kcal = Math.round((gasto + ajuste) / 10) * 10;

  const avisos = [];
  const minimo = minimoSeguro(perfil.sexo);
  if (kcal < minimo) {
    avisos.push('El objetivo salía por debajo de ' + minimo + ' kcal. Lo he subido a ese mínimo: bajar más rápido no es mejor, y a ese nivel cuesta cubrir lo básico.');
    kcal = minimo;
  }
  if (Math.abs(perfil.ritmo) > 0.9) {
    avisos.push('Un ritmo de ' + perfil.ritmo + ' kg por semana es agresivo. Lo habitual y sostenible es entre 0,25 y 0,75 kg.');
  }
  if (perfil.meta === 'perder' && kcal < basal) {
    avisos.push('Tu objetivo queda por debajo de tu metabolismo basal estimado (' + Math.round(basal) + ' kcal). Es normal en déficits marcados, pero conviene no alargarlo mucho.');
  }

  const m = macros(kcal, perfil.pesoKg, perfil.meta);

  return {
    kcal: kcal,
    prote: m.prote,
    carbs: m.carbs,
    grasa: m.grasa,
    agua: objetivoAgua(perfil.pesoKg),
    basal: Math.round(basal),
    gasto: Math.round(gasto),
    ajuste: Math.round(ajuste),
    metodo: 'Mifflin-St Jeor',
    fecha: new Date().toISOString().slice(0, 10),
    manual: false,
    avisos: avisos
  };
}

/* ---------------------------------------------------------- Entrenamiento */

/** 1RM estimado con la fórmula de Epley: cuánto levantarías a una sola repetición. */
export function estimar1RM(kg, reps) {
  if (!kg || !reps) return 0;
  if (reps === 1) return kg;
  return Math.round(kg * (1 + reps / 30) * 10) / 10;
}

/** Volumen de una serie: repeticiones por kilos. Es la "cantidad de trabajo". */
export function volumenSerie(serie) {
  if (!serie.hecha) return 0;
  return (serie.reps || 0) * (serie.kg || 0);
}

export function volumenEntreno(entreno) {
  let total = 0;
  (entreno.ejercicios || []).forEach((ej) => {
    (ej.series || []).forEach((s) => { total += volumenSerie(s); });
  });
  return Math.round(total);
}

/* ------------------------------------------------------------------ Cardio */

/* Equivalentes metabólicos (METs) aproximados por actividad. */
export const ACTIVIDADES_CARDIO = [
  { id: 'caminar', nombre: 'Caminar', met: 3.5 },
  { id: 'correr', nombre: 'Correr', met: 9.8 },
  { id: 'bici', nombre: 'Bicicleta', met: 7.5 },
  { id: 'natacion', nombre: 'Natación', met: 8.0 },
  { id: 'futbol', nombre: 'Fútbol', met: 7.0 },
  { id: 'futsal', nombre: 'Fútbol sala', met: 8.0 },
  { id: 'senderismo', nombre: 'Senderismo', met: 6.0 },
  { id: 'eliptica', nombre: 'Elíptica', met: 5.0 },
  { id: 'remo', nombre: 'Remo', met: 7.0 },
  { id: 'pesas', nombre: 'Pesas', met: 5.0 },
  { id: 'otro', nombre: 'Otra actividad', met: 5.0 }
];

/** Calorías de cardio ESTIMADAS. Un MET = 1 kcal por kg y por hora, aproximadamente. */
export function kcalCardio(actividadId, minutos, pesoKg) {
  const a = ACTIVIDADES_CARDIO.find((x) => x.id === actividadId) || ACTIVIDADES_CARDIO[0];
  return Math.round(a.met * pesoKg * (minutos / 60));
}

/* ------------------------------------------------------------------ Varios */

/** Media móvil: suaviza el ruido diario del peso (agua, sal, digestión). */
export function mediaMovil(valores, ventana) {
  const salida = [];
  for (let i = 0; i < valores.length; i++) {
    const desde = Math.max(0, i - ventana + 1);
    const trozo = valores.slice(desde, i + 1);
    salida.push(trozo.reduce((a, b) => a + b, 0) / trozo.length);
  }
  return salida;
}

/** Convierte una cantidad + unidad a gramos. */
export function aGramos(cantidad, unidad, gramosPorRacion) {
  const n = Number(cantidad) || 0;
  switch (unidad) {
    case 'g': return n;
    case 'ml': return n;                       // aproximación: 1 ml ≈ 1 g
    case 'racion': return n * (gramosPorRacion || 100);
    case 'oz': return n * 28.35;
    case 'taza': return n * 240;
    case 'cucharada': return n * 15;
    case 'cucharadita': return n * 5;
    default: return n;
  }
}
